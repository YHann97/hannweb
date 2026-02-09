// components/ServantLeader.tsx

import React from 'react';
import BlogCarousel from './BlogCarouselV2';

const servantLeaderPosts = [
  {
    id: 'servant1',
    title: 'Saints Advocate',
    excerpt: "'Community', a phrase that well-describes my journey with Saints Advocate. From young adults to the elderly, my experience has developed and immersed myself right into Singapore's multicultural and diverse society, understanding its struggles and aspirations.",
    imageUrl: '/img/VOGroup.jpg',
    substackUrl: 'https://hannliew.substack.com/p/saints-advocate',
  },
];

const ServantLeader = () => {
  return <BlogCarousel title="Servant Leadership" posts={servantLeaderPosts} />;
};

export default ServantLeader;