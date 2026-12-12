import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, event
from sqlalchemy.orm import sessionmaker
from app.main import app
from app.database import Base, get_db

ORIGIN = 'http://localhost:8000'

@pytest.fixture
def clients(tmp_path):
    engine = create_engine(f'sqlite:///{tmp_path / "test.db"}', connect_args={'check_same_thread': False})
    @event.listens_for(engine, 'connect')
    def foreign_keys(conn, _):
        conn.execute('PRAGMA foreign_keys=ON')
    Base.metadata.create_all(engine)
    Session = sessionmaker(bind=engine, autoflush=False)
    def override():
        with Session() as db:
            yield db
    app.dependency_overrides[get_db] = override
    try:
        with TestClient(app, base_url=ORIGIN, headers={'Origin': ORIGIN}) as a, TestClient(app, base_url=ORIGIN, headers={'Origin': ORIGIN}) as b:
            yield a,b
    finally:
        app.dependency_overrides.pop(get_db, None)
        engine.dispose()

def expect(response, status):
    assert response.status_code == status, response.text
    return response.json() if response.content else None

def login(c, second=False):
    return expect(c.post('/api/auth/login', json={'email':'tester@example.com' if second else 'demo@example.com','password':'Test1234' if second else 'Demo1234'}),200)

def zone(c):
    login(c)
    z=expect(c.post('/api/zones',json={'domain_name':'phase49.example.com','tier':'advanced'}),201)
    assert z['record_count']==2
    return '/api/zones/'+z['id']

def record(c,p,name='api',**kw):
    return expect(c.post(p+'/records',json={'name':name,'record_type':'A','values':['192.0.2.10'],**kw}),201)

def test_auth(clients):
    a,b=clients
    expect(a.get('/api/zones'),401)
    expect(a.get('/api/history'),401)
    expect(a.post('/api/auth/login',headers={'Origin':'https://untrusted.example'},json={'email':'demo@example.com','password':'Demo1234'}),403)
    login(a)
    expect(a.get('/api/auth/me'),200)
    expect(a.post('/api/auth/logout'),200)
    expect(a.get('/api/auth/me'),401)

def test_zones(clients):
    a,_=clients;p=zone(a)
    assert expect(a.get(p),200)['tier']=='advanced'
    assert expect(a.get('/api/zones',params={'tier':'advanced'}),200)['total']==1
    assert expect(a.patch(p,json={'tier':'standard','comment':'updated'}),200)['tier']=='standard'
    r=record(a,p)
    assert expect(a.get(p),200)['record_count']==3
    expect(a.delete(p),409)
    expect(a.delete(p+'/records/'+r['id']),204)
    expect(a.delete(p),204)
    h=expect(a.get('/api/history',params={'zone_id':p.split('/')[-1],'action':'DELETE'}),200)
    assert any(x['resource_type']=='hosted_zone' for x in h['items'])

@pytest.mark.parametrize('policy,config',[('simple',{}),('weighted',{'weight':70}),('latency',{'region':'ap-south-1'}),('failover',{'role':'primary'}),('geolocation',{'location':'IN'}),('geoproximity',{'location':'ap-south-1','bias':20}),('multivalue',{}),('ip_based',{'cidr_collection':'office','location':'india'})])
def test_routing(clients,policy,config):
    a,_=clients;p=zone(a)
    r=record(a,p,routing_policy=policy,routing_config=config,set_identifier='' if policy=='simple' else 'server-a')
    assert r['routing_config']==config
    assert expect(a.get(p+'/records',params={'routing_policy':policy}),200)['total']==(3 if policy=='simple' else 1)

def test_conflicts(clients):
    a,_=clients;p=zone(a);url=p+'/records'
    data={'name':'api','record_type':'A','values':['192.0.2.10'],'routing_policy':'weighted','set_identifier':'a','routing_config':{'weight':70}}
    expect(a.post(url,json=data),201)
    expect(a.post(url,json={**data,'set_identifier':'b'}),201)
    expect(a.post(url,json=data),409)
    expect(a.post(url,json={**data,'routing_policy':'simple','set_identifier':'','routing_config':{}}),409)
    expect(a.post(url,json={**data,'name':'bad','routing_config':{'weight':300}}),422)

def test_protection_alias(clients):
    a, _ = clients
    p = zone(a)

    r = record(a, p, is_protected=True, comment='protected')
    url = p + '/records/' + r['id']

    # Protected record cannot be deleted
    expect(a.delete(url), 409)

    # Protected record cannot be modified
    expect(a.patch(url, json={'ttl': 600}), 409)

    # Protection cannot be bypassed
    expect(a.patch(url, json={
        'is_protected': False,
        'ttl': 600
    }), 409)

    # Remove protection
    assert expect(a.patch(url, json={
        'is_protected': False
    }), 200)['is_protected'] is False

    # Modification is now allowed
    expect(a.patch(url, json={'ttl': 600}), 200)

    # Deletion is now allowed
    expect(a.delete(url), 204)

def test_bulk(clients):
    a,_=clients;p=zone(a);url=p+'/records'
    d=lambda n,v='192.0.2.10': {'name':n,'record_type':'A','values':[v]}
    expect(a.post(url+'/bulk',json={'records':[d('rollback'),d('bad','999.999.999.999')]}),422)
    assert expect(a.get(url,params={'search':'rollback'}),200)['total']==0
    rs=expect(a.post(url+'/bulk',json={'records':[d('one'),d('two')]}),201)
    ids=[r['id'] for r in rs]
    expect(a.patch(url+'/'+ids[1],json={'is_protected':True}),200)
    expect(a.post(url+'/bulk-delete',json={'record_ids':ids}),409)
    for i in ids: expect(a.get(url+'/'+i),200)
    expect(a.patch(url+'/'+ids[1],json={'is_protected':False}),200)
    assert expect(a.post(url+'/bulk-delete',json={'record_ids':ids}),200)['deleted_count']==2
    for i in ids: expect(a.get(url+'/'+i),404)

def test_tags_history_isolation(clients):
    a,b=clients;p=zone(a);login(b,True)
    t=expect(a.post(p+'/tags',json={'key':'Environment','value':'Production'}),201)
    expect(a.post(p+'/tags',json={'key':'Environment'}),409)
    assert len(expect(a.get(p+'/tags'),200))==1
    expect(a.patch(p+'/tags/'+t['id'],json={'value':'Development'}),200)
    r=record(a,p)
    expect(b.get(p),404)
    expect(b.get(p+'/tags'),404)
    expect(b.post(p+'/tags',json={'key':'Other'}),404)
    expect(b.patch(p+'/tags/'+t['id'],json={'value':'Other'}),404)
    expect(b.delete(p+'/tags/'+t['id']),404)
    expect(b.post(p+'/records/bulk',json={'records':[{'name':'other','record_type':'A','values':['192.0.2.1']}]}),404)
    expect(b.post(p+'/records/bulk-delete',json={'record_ids':[r['id']]}),404)
    assert expect(b.get('/api/history'),200)['total']==0
    expect(a.delete(p+'/tags/'+t['id']),204)
    h=expect(a.get('/api/history',params={'zone_id':p.split('/')[-1]}),200)
    assert {'CREATE','UPDATE','DELETE'} <= {x['action'] for x in h['items'] if x['resource_type']=='zone_tag'}
