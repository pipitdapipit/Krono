"use client";

import { type ComponentProps, useState } from "react";
import { IconEye, IconEyeOff } from "./icons";

/** Password field with a button that shows or hides what was typed. */
export function PasswordInput({ className = "", ...props }: Omit<ComponentProps<"input">, "type">) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="relative">
      <input {...props} type={visible ? "text" : "password"} className={`field pr-10 ${className}`} />
      <button
        type="button"
        onClick={() => setVisible(!visible)}
        aria-label={visible ? "Sembunyikan password" : "Tampilkan password"}
        aria-pressed={visible}
        title={visible ? "Sembunyikan password" : "Tampilkan password"}
        className="absolute inset-y-0 right-0 grid w-10 place-items-center rounded-r-md text-paper-faint transition-colors hover:text-paper focus-visible:text-paper"
      >
        {visible ? <IconEyeOff className="size-4" /> : <IconEye className="size-4" />}
      </button>
    </div>
  );
}
