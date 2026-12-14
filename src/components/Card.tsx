import type { HTMLAttributes, ReactNode } from "react";
import styles from "./Card.module.css";

export interface CardProps extends HTMLAttributes<HTMLElement> {
  children: ReactNode;
  as?: "div" | "section" | "article";
}

export function Card({
  children,
  as = "div",
  className,
  ...rest
}: CardProps) {
  const Component = as;
  const classes = [styles.card, className ?? ""].filter(Boolean).join(" ");

  return (
    <Component {...rest} className={classes}>
      {children}
    </Component>
  );
}

