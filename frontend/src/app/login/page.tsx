"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";

import {
  Alert,
  Button,
  FormField,
  Input,
  SpaceBetween,
} from "@cloudscape-design/components";

import { useAuth } from "@/providers/AuthProvider";

export default function LoginPage() {
  const router = useRouter();
  const { login, user } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (user) {
      router.replace("/hosted-zones");
    }
  }, [user, router]);

  async function handleSubmit(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    setError("");
    setSubmitting(true);

    try {
      await login(email, password);
      router.replace("/hosted-zones");
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Unable to sign in"
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="login-page">

      <div className="login-brand">aws</div>

      <div className="login-card">

        <h1>Sign in to the console</h1>

        <p className="login-description">
          Sign in to manage your Route 53 resources.
        </p>

        <form onSubmit={handleSubmit}>

          <SpaceBetween size="l">

            {error && (
              <Alert type="error">
                {error}
              </Alert>
            )}

            <FormField label="Email address">
              <Input
                type="email"
                value={email}
                onChange={({ detail }) =>
                  setEmail(detail.value)
                }
                placeholder="Enter your email address"
              />
            </FormField>

            <FormField label="Password">
              <Input
                type="password"
                value={password}
                onChange={({ detail }) =>
                  setPassword(detail.value)
                }
                placeholder="Enter your password"
              />
            </FormField>

            <Button
              variant="primary"
              formAction="submit"
              loading={submitting}
              disabled={!email || !password}
              fullWidth
            >
              Sign in
            </Button>

            <div className="demo-credentials">
              <strong>Demo account</strong>

              <p>Email: demo@example.com</p>
              <p>Password: Demo1234</p>

              <Button
                formAction="none"
                onClick={() => {
                  setEmail("demo@example.com");
                  setPassword("Demo1234");
                }}
              >
                Use demo credentials
              </Button>
            </div>

          </SpaceBetween>
        </form>
      </div>

      <p className="login-footer">
        Route 53 Clone · Educational simulation · Not affiliated with AWS
      </p>
    </div>
  );
}