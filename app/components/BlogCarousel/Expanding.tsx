// components/Expanding.tsx
import React from 'react';
import BlogCarousel from './BlogCarouselV2';

const expandingPosts = [
  {
    id: 'expanding1',
    title: "Google DevFest",
    excerpt: 'With AI assistants becoming increasingly integrated, they have become an essential component of our lives. From AI-Suggested search results to Agentic systems that boost workplace efficiency.',
    imageUrl: '/img/GoogleDev.jpg',
    substackUrl: 'https://hannliew.substack.com/p/google-devfest',
    tags: ['Future Tech']
  },
  {
    id: 'expanding2',
    title: 'NUS ISS Learning Festival 2024',
    excerpt: 'Overall, during the NUS ISS Learning Festival, I realised the importance in striking a careful balance between the advancement of technology and effective legislative frameworks.',
    imageUrl: '/img/NUSISS.jpg',
    substackUrl: 'https://hannliew.substack.com/p/nus-iss-learning-festival',
    tags: ['Tech Governance']
  },
];

const Expanding = () => {
  return <BlogCarousel title="Expanding Perspectives" posts={expandingPosts} />;
};

export default Expanding;