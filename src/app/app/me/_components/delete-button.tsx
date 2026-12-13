"use client";

import { deleteAccount } from "@/app/auth/actions";

export function DeleteButton() {
  return (
    <form action={deleteAccount} onSubmit={(e) => {
      if (!confirm("Delete your account, plan and history? This can't be undone. Any subscription is cancelled.")) e.preventDefault();
    }}>
      <button type="submit" className="text-sm text-alert hover:underline">Delete my account and data</button>
    </form>
  );
}
