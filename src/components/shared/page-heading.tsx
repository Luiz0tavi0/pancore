import Link from "next/link";

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

interface PageHeadingProps {
  title: string;
  description: string;
  breadcrumbs: BreadcrumbItem[];
}

export function PageHeading({
  title,
  description,
  breadcrumbs,
}: PageHeadingProps) {
  return (
    <div className="mb-7 min-w-0">
      <nav aria-label="Navegação estrutural" className="mb-3 text-sm text-muted">
        <ol className="flex flex-wrap items-center gap-2">
          {breadcrumbs.map((item, index) => (
            <li className="flex items-center gap-2" key={`${item.label}-${index}`}>
              {index > 0 && <span aria-hidden="true">/</span>}
              {item.href ? (
                <Link className="transition-colors hover:text-institutional" href={item.href}>
                  {item.label}
                </Link>
              ) : (
                <span aria-current="page" className="text-foreground">
                  {item.label}
                </span>
              )}
            </li>
          ))}
        </ol>
      </nav>
      <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{title}</h1>
      <p className="mt-2 max-w-3xl text-sm leading-6 text-muted sm:text-base">
        {description}
      </p>
    </div>
  );
}
