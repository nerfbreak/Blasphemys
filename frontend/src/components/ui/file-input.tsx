"use client";

import * as React from "react";
import { FolderOpen, FileCheck, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export interface FileInputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "type" | "value"> {
  selectedFile?: File | null;
  onFileSelect?: (file: File | null) => void;
  placeholder?: string;
}

export const FileInput = React.forwardRef<HTMLInputElement, FileInputProps>(
  (
    {
      className,
      accept,
      selectedFile,
      onFileSelect,
      onChange,
      placeholder = "Choose file...",
      disabled,
      ...props
    },
    ref
  ) => {
    const inputRef = React.useRef<HTMLInputElement | null>(null);
    const [internalFile, setInternalFile] = React.useState<File | null>(
      selectedFile || null
    );

    React.useImperativeHandle(ref, () => inputRef.current as HTMLInputElement);

    React.useEffect(() => {
      if (selectedFile !== undefined) {
        setInternalFile(selectedFile);
      }
    }, [selectedFile]);

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0] || null;
      setInternalFile(file);
      onFileSelect?.(file);
      onChange?.(e);
    };

    const handleClear = (e: React.MouseEvent) => {
      e.stopPropagation();
      e.preventDefault();
      if (inputRef.current) {
        inputRef.current.value = "";
      }
      setInternalFile(null);
      onFileSelect?.(null);
    };

    const currentFile = selectedFile !== undefined ? selectedFile : internalFile;

    return (
      <div
        onClick={() => !disabled && inputRef.current?.click()}
        className={cn(
          "relative flex h-9 w-full items-center justify-between gap-2 rounded-md border border-input bg-card px-2.5 py-1.5 text-xs text-muted-foreground shadow-sm transition-colors cursor-pointer hover:bg-muted/40 focus-within:ring-1 focus-within:ring-ring",
          disabled && "cursor-not-allowed opacity-50 hover:bg-card",
          className
        )}
      >
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          disabled={disabled}
          onChange={handleFileChange}
          className="sr-only"
          {...props}
        />

        <div className="flex items-center gap-2 min-w-0 overflow-hidden">
          {currentFile ? (
            <FileCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
          ) : (
            <FolderOpen className="h-4 w-4 text-muted-foreground shrink-0" />
          )}
          <span
            className={cn(
              "truncate font-medium",
              currentFile ? "text-foreground font-mono" : "text-muted-foreground"
            )}
          >
            {currentFile ? currentFile.name : placeholder}
          </span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {currentFile ? (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-6 w-6 text-muted-foreground hover:text-destructive"
              onClick={handleClear}
              disabled={disabled}
              title="Remove file"
            >
              <X className="h-3.5 w-3.5" />
            </Button>
          ) : (
            <Button
              type="button"
              variant="secondary"
              size="icon"
              className="h-6 w-6 pointer-events-none"
              disabled={disabled}
              title="Browse file"
            >
              <FolderOpen className="h-3.5 w-3.5" />
            </Button>
          )}
        </div>
      </div>
    );
  }
);

FileInput.displayName = "FileInput";
