import { forwardRef } from 'react';
import { Link as RouterLink, type LinkProps } from 'react-router-dom';
import { useGroupBase } from './context';
import { groupPath } from './paths';

/** Link do react-router que entende o grupo atual (use no lugar do Link dentro das páginas de um grupo) */
export const Link = forwardRef<HTMLAnchorElement, LinkProps>(function GroupLink({ to, ...props }, ref) {
  const base = useGroupBase();
  return <RouterLink ref={ref} to={typeof to === 'string' ? groupPath(base, to) : to} {...props} />;
});
