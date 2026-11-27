import { useEffect, useState } from 'react';

export type RouteName =
  | 'home'
  | 'shop'
  | 'category'
  | 'product'
  | 'tryon'
  | 'cart'
  | 'checkout'
  | 'order-success'
  | 'track-order'
  | 'account'
  | 'seller'
  | 'affiliate'
  | 'about'
  | 'contact'
  | 'chairman'
  | 'managing-director'
  | 'faq'
  | 'shipping-policy'
  | 'returns-refund'
  | 'privacy-policy'
  | 'terms'
  | 'brand-kit'
  | 'verify-member'
  | 'admin-pipeline-test'
  | 'admin';

export interface ParsedRoute {
  name: RouteName;
  pathname: string;
  search: string;
  params: Record<string, string>;
  query: URLSearchParams;
}

export function parseRoute(pathnameRaw?: string, searchRaw?: string): ParsedRoute {
  const pathname = (pathnameRaw ?? (typeof window !== 'undefined' ? window.location.pathname : '/')).replace(/\/+$/, '') || '/';
  const search = searchRaw ?? (typeof window !== 'undefined' ? window.location.search : '');
  const query = new URLSearchParams(search);

  if (pathname === '/' || pathname === '') {
    return { name: 'home', pathname: '/', search, params: {}, query };
  }
  if (pathname === '/shop') {
    return { name: 'shop', pathname, search, params: {}, query };
  }
  if (pathname.startsWith('/category/')) {
    const slug = decodeURIComponent(pathname.slice('/category/'.length));
    return { name: 'category', pathname, search, params: { slug }, query };
  }
  if (pathname.startsWith('/product/')) {
    const slug = decodeURIComponent(pathname.slice('/product/'.length));
    return { name: 'product', pathname, search, params: { slug }, query };
  }
  if (pathname === '/try-on') {
    return { name: 'tryon', pathname, search, params: {}, query };
  }
  if (pathname === '/cart') {
    return { name: 'cart', pathname, search, params: {}, query };
  }
  if (pathname === '/checkout') {
    return { name: 'checkout', pathname, search, params: {}, query };
  }
  if (pathname.startsWith('/order-success/')) {
    const orderNumber = decodeURIComponent(pathname.slice('/order-success/'.length));
    return { name: 'order-success', pathname, search, params: { orderNumber }, query };
  }
  if (pathname === '/track-order') {
    return { name: 'track-order', pathname, search, params: {}, query };
  }
  if (pathname === '/account') {
    return { name: 'account', pathname, search, params: {}, query };
  }
  if (pathname === '/seller') {
    return { name: 'seller', pathname, search, params: {}, query };
  }
  if (pathname === '/affiliate') {
    return { name: 'affiliate', pathname, search, params: {}, query };
  }
  if (pathname === '/about') {
    return { name: 'about', pathname, search, params: {}, query };
  }
  if (pathname === '/contact') {
    return { name: 'contact', pathname, search, params: {}, query };
  }
  if (pathname === '/chairman') {
    return { name: 'chairman', pathname, search, params: { slug: 'chairman' }, query };
  }
  if (pathname === '/managing-director') {
    return { name: 'managing-director', pathname, search, params: { slug: 'managing-director' }, query };
  }
  if (pathname === '/faq') {
    return { name: 'faq', pathname, search, params: {}, query };
  }
  if (pathname === '/shipping-policy') {
    return { name: 'shipping-policy', pathname, search, params: {}, query };
  }
  if (pathname === '/returns-refund') {
    return { name: 'returns-refund', pathname, search, params: {}, query };
  }
  if (pathname === '/privacy-policy') {
    return { name: 'privacy-policy', pathname, search, params: {}, query };
  }
  if (pathname === '/terms') {
    return { name: 'terms', pathname, search, params: {}, query };
  }
  if (pathname === '/brand-kit') {
    return { name: 'brand-kit', pathname, search, params: {}, query };
  }
  if (pathname === '/verify-member') {
    return { name: 'verify-member', pathname, search, params: {}, query };
  }
  if (pathname === '/admin/pipeline-test') {
    return { name: 'admin-pipeline-test', pathname, search, params: {}, query };
  }
  if (pathname === '/admin') {
    return { name: 'admin', pathname, search, params: {}, query };
  }

  return { name: 'home', pathname: '/', search, params: {}, query };
}

export function navigateTo(url: string, options?: { replace?: boolean; scrollTop?: boolean }): void {
  if (typeof window === 'undefined') return;
  const target = url.startsWith('/') ? url : `/${url}`;
  const current = `${window.location.pathname}${window.location.search}`;
  if (current !== target) {
    if (options?.replace) {
      window.history.replaceState(null, '', target);
    } else {
      window.history.pushState(null, '', target);
    }
    window.dispatchEvent(new Event('sk:routechange'));
  }
  if (options?.scrollTop !== false) {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}

export function useRoute(): ParsedRoute {
  const [route, setRoute] = useState<ParsedRoute>(() => parseRoute());

  useEffect(() => {
    const sync = () => setRoute(parseRoute());
    window.addEventListener('popstate', sync);
    window.addEventListener('sk:routechange', sync);
    return () => {
      window.removeEventListener('popstate', sync);
      window.removeEventListener('sk:routechange', sync);
    };
  }, []);

  return route;
}

export function updatePageMeta(meta: {
  title: string;
  description: string;
  canonicalPath?: string;
  schemaJson?: Record<string, unknown> | null;
}): void {
  if (typeof document === 'undefined') return;
  document.title = meta.title;

  const setMetaContent = (selector: string, content: string) => {
    const el = document.querySelector(selector);
    if (el) el.setAttribute('content', content);
  };
  setMetaContent('meta[name="description"]', meta.description);
  setMetaContent('meta[property="og:title"]', meta.title);
  setMetaContent('meta[property="og:description"]', meta.description);

  const canonicalUrl = `https://swapsnokutheir.com${meta.canonicalPath || window.location.pathname}`;
  let link = document.querySelector('link[rel="canonical"]');
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', canonicalUrl);

  const existingSchema = document.getElementById('sk-route-schema');
  if (meta.schemaJson) {
    const script = existingSchema || document.createElement('script');
    script.id = 'sk-route-schema';
    script.setAttribute('type', 'application/ld+json');
    script.textContent = JSON.stringify(meta.schemaJson);
    if (!existingSchema) document.head.appendChild(script);
  } else if (existingSchema) {
    existingSchema.remove();
  }
}
