// components/ServantLeader.tsx
import React from 'react';
import BlogCarousel from './BlogCarouselV2';

const servantLeaderPosts = [
  {
    id: 'servant1',
    title: 'Saints Advocate',
    excerpt: "'Community', a phrase that well-describes my journey with Saints Advocate. From the youth to the elderly, my experience encouraged a deep immersion into Singapore’s multicultural society.",
    imageUrl: '/img/VOGroup.jpg',
    substackUrl: 'https://hannliew.substack.com/p/saints-advocate',
    tags: ['Volunteering']
  },
];

const ServantLeader = () => {
  return <BlogCarousel title="Servant Leadership" posts={servantLeaderPosts} />;
};

export default ServantLeader;