import * as React from "react";
import { useRender } from "@base-ui/react/use-render";
import { mergeProps } from "@base-ui/react/merge-props";
import { ChevronRight, MoreHorizontal } from "lucide-react";
import { cn } from "@/lib/utils";

const Breadcrumb = React.forwardRef<
  HTMLElement,
  React.ComponentPropsWithoutRef<"nav"> & {
    separator?: React.ReactNode;
    render?: useRender.ComponentProps<"nav">["render"];
  }
>(({ className, render, ...props }, ref) => {
  return useRender({
    defaultTagName: "nav",
    ref,
    props: mergeProps<"nav">(
      {
        "aria-label": "breadcrumb",
        className,
      },
      props
    ),
    render,
    state: { slot: "breadcrumb" },
  });
});
Breadcrumb.displayName = "Breadcrumb";

const BreadcrumbList = React.forwardRef<
  HTMLOListElement,
  React.ComponentPropsWithoutRef<"ol"> & {
    render?: useRender.ComponentProps<"ol">["render"];
  }
>(({ className, render, ...props }, ref) => {
  return useRender({
    defaultTagName: "ol",
    ref,
    props: mergeProps<"ol">(
      {
        className: cn(
          "flex flex-wrap items-center gap-1.5 break-words text-xs text-muted-foreground sm:gap-2",
          className
        ),
      },
      props
    ),
    render,
    state: { slot: "breadcrumb-list" },
  });
});
BreadcrumbList.displayName = "BreadcrumbList";

const BreadcrumbItem = React.forwardRef<
  HTMLLIElement,
  React.ComponentPropsWithoutRef<"li"> & {
    render?: useRender.ComponentProps<"li">["render"];
  }
>(({ className, render, ...props }, ref) => {
  return useRender({
    defaultTagName: "li",
    ref,
    props: mergeProps<"li">(
      {
        className: cn("inline-flex items-center gap-1.5", className),
      },
      props
    ),
    render,
    state: { slot: "breadcrumb-item" },
  });
});
BreadcrumbItem.displayName = "BreadcrumbItem";

const BreadcrumbLink = React.forwardRef<
  HTMLAnchorElement,
  React.ComponentPropsWithoutRef<"a"> & {
    asChild?: boolean;
    render?: useRender.ComponentProps<"a">["render"];
  }
>(({ asChild = false, className, children, render, ...props }, ref) => {
  if (asChild && React.isValidElement(children)) {
    const child = children as React.ReactElement<{ className?: string }>;
    return React.cloneElement(child, {
      className: cn("transition-colors hover:text-foreground", child.props?.className, className),
      ...props,
    });
  }

  return useRender({
    defaultTagName: "a",
    ref,
    props: mergeProps<"a">(
      {
        className: cn("transition-colors hover:text-foreground cursor-pointer", className),
        children,
      },
      props
    ),
    render,
    state: { slot: "breadcrumb-link" },
  });
});
BreadcrumbLink.displayName = "BreadcrumbLink";

const BreadcrumbPage = React.forwardRef<
  HTMLSpanElement,
  React.ComponentPropsWithoutRef<"span"> & {
    render?: useRender.ComponentProps<"span">["render"];
  }
>(({ className, render, ...props }, ref) => {
  return useRender({
    defaultTagName: "span",
    ref,
    props: mergeProps<"span">(
      {
        role: "link",
        "aria-disabled": "true",
        "aria-current": "page",
        className: cn("font-medium text-foreground", className),
      },
      props
    ),
    render,
    state: { slot: "breadcrumb-page" },
  });
});
BreadcrumbPage.displayName = "BreadcrumbPage";

const BreadcrumbSeparator = ({
  children,
  className,
  ...props
}: React.ComponentProps<"li">) => (
  <li
    role="presentation"
    aria-hidden="true"
    className={cn("[&>svg]:size-3.5 opacity-50", className)}
    {...props}
  >
    {children ?? <ChevronRight />}
  </li>
);
BreadcrumbSeparator.displayName = "BreadcrumbSeparator";

const BreadcrumbEllipsis = ({
  className,
  ...props
}: React.ComponentProps<"span">) => (
  <span
    role="presentation"
    aria-hidden="true"
    className={cn("flex h-8 w-8 items-center justify-center", className)}
    {...props}
  >
    <MoreHorizontal className="size-3.5" />
    <span className="sr-only">More</span>
  </span>
);
BreadcrumbEllipsis.displayName = "BreadcrumbEllipsis";

export {
  Breadcrumb,
  BreadcrumbList,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbPage,
  BreadcrumbSeparator,
  BreadcrumbEllipsis,
};
