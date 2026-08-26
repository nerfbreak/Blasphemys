import * as React from "react";
import { useRender } from "@base-ui/react/use-render";
import { mergeProps } from "@base-ui/react/merge-props";
import { cn } from "@/lib/utils";

export interface FrameProps extends React.HTMLAttributes<HTMLDivElement> {
  render?: useRender.ComponentProps<"div">["render"];
}

const Frame = React.forwardRef<HTMLDivElement, FrameProps>(
  ({ className, render, ...props }, ref) => {
    return useRender({
      defaultTagName: "div",
      ref,
      props: mergeProps<"div">(
        {
          className: cn(
            "rounded-lg border border-border bg-card text-card-foreground shadow-xs overflow-hidden transition-all",
            className
          ),
        },
        props
      ),
      render,
      state: { slot: "frame" },
    });
  }
);
Frame.displayName = "Frame";

export interface FrameHeaderProps extends React.HTMLAttributes<HTMLDivElement> {
  render?: useRender.ComponentProps<"div">["render"];
}

const FrameHeader = React.forwardRef<HTMLDivElement, FrameHeaderProps>(
  ({ className, render, ...props }, ref) => {
    return useRender({
      defaultTagName: "div",
      ref,
      props: mergeProps<"div">(
        {
          className: cn(
            "flex items-center justify-between border-b border-border bg-transparent px-5 py-3.5 text-xs",
            className
          ),
        },
        props
      ),
      render,
      state: { slot: "frame-header" },
    });
  }
);
FrameHeader.displayName = "FrameHeader";

export interface FrameTitleProps extends React.HTMLAttributes<HTMLHeadingElement> {
  render?: useRender.ComponentProps<"h3">["render"];
}

const FrameTitle = React.forwardRef<HTMLHeadingElement, FrameTitleProps>(
  ({ className, render, ...props }, ref) => {
    return useRender({
      defaultTagName: "h3",
      ref,
      props: mergeProps<"h3">(
        {
          className: cn(
            "text-xs font-semibold uppercase tracking-wider text-foreground font-mono flex items-center gap-2",
            className
          ),
        },
        props
      ),
      render,
      state: { slot: "frame-title" },
    });
  }
);
FrameTitle.displayName = "FrameTitle";

export interface FrameDescriptionProps extends React.HTMLAttributes<HTMLParagraphElement> {
  render?: useRender.ComponentProps<"p">["render"];
}

const FrameDescription = React.forwardRef<HTMLParagraphElement, FrameDescriptionProps>(
  ({ className, render, ...props }, ref) => {
    return useRender({
      defaultTagName: "p",
      ref,
      props: mergeProps<"p">(
        {
          className: cn("text-xs text-muted-foreground", className),
        },
        props
      ),
      render,
      state: { slot: "frame-description" },
    });
  }
);
FrameDescription.displayName = "FrameDescription";

export interface FrameContentProps extends React.HTMLAttributes<HTMLDivElement> {
  render?: useRender.ComponentProps<"div">["render"];
}

const FrameContent = React.forwardRef<HTMLDivElement, FrameContentProps>(
  ({ className, render, ...props }, ref) => {
    return useRender({
      defaultTagName: "div",
      ref,
      props: mergeProps<"div">(
        {
          className: cn("p-5", className),
        },
        props
      ),
      render,
      state: { slot: "frame-content" },
    });
  }
);
FrameContent.displayName = "FrameContent";

export interface FrameFooterProps extends React.HTMLAttributes<HTMLDivElement> {
  render?: useRender.ComponentProps<"div">["render"];
}

const FrameFooter = React.forwardRef<HTMLDivElement, FrameFooterProps>(
  ({ className, render, ...props }, ref) => {
    return useRender({
      defaultTagName: "div",
      ref,
      props: mergeProps<"div">(
        {
          className: cn(
            "flex items-center justify-between border-t border-border bg-muted/20 px-5 py-3.5 text-xs",
            className
          ),
        },
        props
      ),
      render,
      state: { slot: "frame-footer" },
    });
  }
);
FrameFooter.displayName = "FrameFooter";

export interface FrameActionProps extends React.HTMLAttributes<HTMLDivElement> {
  render?: useRender.ComponentProps<"div">["render"];
}

const FrameAction = React.forwardRef<HTMLDivElement, FrameActionProps>(
  ({ className, render, ...props }, ref) => {
    return useRender({
      defaultTagName: "div",
      ref,
      props: mergeProps<"div">(
        {
          className: cn("flex items-center gap-2", className),
        },
        props
      ),
      render,
      state: { slot: "frame-action" },
    });
  }
);
FrameAction.displayName = "FrameAction";

export {
  Frame,
  FrameHeader,
  FrameTitle,
  FrameDescription,
  FrameContent,
  FrameFooter,
  FrameAction,
  // Coss CardFrame aliases for backward & interoperability
  Frame as CardFrame,
  FrameHeader as CardFrameHeader,
  FrameTitle as CardFrameTitle,
  FrameDescription as CardFrameDescription,
  FrameContent as CardFrameContent,
  FrameFooter as CardFrameFooter,
  FrameAction as CardFrameAction,
};
