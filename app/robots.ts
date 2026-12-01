import type {MetadataRoute} from 'next';
import {publicIdentity} from '@/lib/public-identity';
export default function robots(): MetadataRoute.Robots {
  return {rules:{userAgent:'*',allow:'/',disallow:['/api/','/inbox','/auth/','/login','/qa/','/preview/']},sitemap:publicIdentity.portfolioOrigin+'/sitemap.xml'};
}
