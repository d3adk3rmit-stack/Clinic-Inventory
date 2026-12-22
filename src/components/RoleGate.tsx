"use client";

import React, { useEffect, useState } from "react";
import { isAdmin } from "@/lib/rbac";

export function useCurrentRole() {
  const [role, setRole] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetch("/api/auth/me")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active) return;
        const user = data?.user ?? data;
        setRole(user?.role ?? null);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return { role, isAdmin: isAdmin(role), loading };
}

export function AdminOnly({
  children,
  fallback = null,
}: {
  children: React.ReactNode;
  fallback?: React.ReactNode;
}) {
  const { isAdmin, loading } = useCurrentRole();
  if (loading || !isAdmin) return <>{fallback}</>;
  return <>{children}</>;
}
