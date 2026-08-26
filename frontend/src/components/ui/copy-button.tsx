"use client";

import React, { useState } from "react";
import { Check, Copy } from "lucide-react";
import { Button, ButtonProps } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

export interface CopyButtonProps extends ButtonProps {
  text: string;
  tooltipText?: string;
  copiedText?: string;
  iconOnly?: boolean;
}

export function CopyButton({
  text,
  tooltipText = "Copy to clipboard",
  copiedText = "Copied!",
  iconOnly = false,
  className,
  variant = "ghost",
  size = "icon-xs",
  children,
  ...props
}: CopyButtonProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch (err) {
      console.error("Failed to copy text:", err);
    }
  };

  const buttonElement = (
    <Button
      variant={variant}
      size={size}
      onClick={handleCopy}
      className={cn("cursor-pointer transition-colors duration-150", className)}
      aria-label={copied ? copiedText : tooltipText}
      {...props}
    >
      {copied ? (
        <Check className="size-3.5 text-emerald-600 dark:text-emerald-400" />
      ) : (
        <Copy className="size-3.5 text-muted-foreground hover:text-foreground" />
      )}
      {!iconOnly && (
        <span className={cn("ml-1.5 text-xs font-mono", copied && "text-emerald-600 dark:text-emerald-400")}>
          {copied ? copiedText : children || text}
        </span>
      )}
    </Button>
  );

  if (iconOnly) {
    return (
      <Tooltip>
        <TooltipTrigger asChild>{buttonElement}</TooltipTrigger>
        <TooltipContent side="top" className="text-[11px] py-1 px-2">
          {copied ? copiedText : tooltipText}
        </TooltipContent>
      </Tooltip>
    );
  }

  return buttonElement;
}
