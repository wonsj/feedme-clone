"use client";

import { useActionState } from "react";

import { Button } from "@/components/ui/button";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { DISPLAY_NAME_MAX } from "@/lib/profile";

import { updateDisplayName, type UpdateProfileState } from "./actions";

const initialState: UpdateProfileState = { status: "idle" };

export function ProfileForm({
  email,
  displayName,
}: {
  email: string;
  displayName: string | null;
}) {
  const [state, formAction, isPending] = useActionState(
    updateDisplayName,
    initialState
  );

  return (
    <form action={formAction}>
      <FieldGroup className="gap-5">
        <Field>
          <FieldLabel htmlFor="email">이메일</FieldLabel>
          <Input id="email" type="email" value={email} readOnly disabled />
          <FieldDescription>이메일은 바꿀 수 없어요.</FieldDescription>
        </Field>
        <Field data-invalid={state.status === "error" ? true : undefined}>
          <FieldLabel htmlFor="display_name">표시 이름</FieldLabel>
          <Input
            id="display_name"
            name="display_name"
            defaultValue={displayName ?? ""}
            maxLength={DISPLAY_NAME_MAX}
            autoComplete="nickname"
          />
          {state.status === "error" && <FieldError>{state.message}</FieldError>}
          {state.status === "success" && (
            <FieldDescription role="status">{state.message}</FieldDescription>
          )}
        </Field>
        <div>
          <Button type="submit" disabled={isPending}>
            {isPending ? "저장 중…" : "저장"}
          </Button>
        </div>
      </FieldGroup>
    </form>
  );
}
