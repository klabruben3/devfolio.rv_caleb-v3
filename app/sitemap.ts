import type {MetadataRoute} from 'next';
import {publicIdentity, publicPaths} from '@/lib/public-identity';
export default function sitemap(): MetadataRoute.Sitemap {
  return publicPaths.map(path=>({url:publicIdentity.portfolioOrigin+path}));
}
