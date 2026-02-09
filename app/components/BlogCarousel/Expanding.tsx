// components/Expanding.tsx

import React from 'react';
import BlogCarousel from './BlogCarouselV2';

const expandingPosts = [
  {
    id: 'expanding1',
    title: "Google DevFest",
    excerpt: 'With AI assistants are becoming increasingly common, they have become an important component of our everyday lives. From AI suggestions in our search results to its use in systems to speed up processes and improve efficiency.',
    imageUrl: '/img/GoogleDev.jpg',
    substackUrl: 'https://hannliew.substack.com/p/google-devfest',
  },
  {
    id: 'expanding2',
    title: 'NUS ISS Learning Festival 2024',
    excerpt: 'Overall, during NUS ISS Learning Festival I realised the importance in striking a careful balance between the advancement and improvement of technology, while ensuring effective legislative and governance is simultaneously introduced to ensure confidence and trust between stakeholders are protected.',
    imageUrl: '/img/NUSISS.jpg',
    substackUrl: 'https://hannliew.substack.com/p/nus-iss-learning-festival',
  },
];

const Expanding = () => {
  return <BlogCarousel title="Expanding Perspectives" posts={expandingPosts} />;
};

export default Expanding;