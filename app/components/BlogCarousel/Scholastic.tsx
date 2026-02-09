// components/Scholastic.tsx
import React from 'react';
import BlogCarousel from './BlogCarouselV2';

const scholasticPosts = [
  {
    id: 'scholar1',
    title: 'NUS Science Research Programme',
    excerpt: 'At the beginning of the year, I signed up for a science research programme with the National University of Singapore. Delightfully, I managed to secure a spot and was the sole participant from my school. Excitement fuelled the months ahead as it was my first dip in the field of research.',
    imageUrl: '/img/ProfPic.jpg',
    substackUrl: 'https://hannliew.substack.com/p/nus-science-research-programme',
    tags: ['Research Methodology']
  },
  {
    id: 'scholar2',
    title: 'Singapore International STEM Innovation Challenge',
    excerpt: 'With "International" in its title, SISTEMIC participants came from all around the world. From the UK to Japan, it hosted a diverse group of students, allowing for significant exchanges of culture and traditions.',
    imageUrl: '/img/SISTEMICGroup.jpg',
    substackUrl: 'https://hannliew.substack.com/p/singapore-international-stem-innovation',
    tags: ['Cross-Cultural Exchange']
  },
  {
    id: 'scholar3',
    title: "Saint Andrew's Got Talent (2nd Place)",
    excerpt: 'Coming to Singapore challenged me to go beyond what I was familiar with. A new beginning — independent living in a new dorm, a new social environment, and limitless opportunities.',
    imageUrl: '/img/SAGT.jpg',
    substackUrl: 'https://hannliew.substack.com/p/saint-andrews-got-talent',
    tags: ['Performing Arts']
  },
  {
    id: 'scholar4',
    title: 'Singapore Science and Engineering Fair',
    excerpt: "It has been sometime since we last met in Prof Nikolai's lab for magnetic nanoparticles experiments. Both teams from Temasek JC and Raffles Institution made it to the finals for SSEF 2025.",
    imageUrl: '/img/SSEF.jpg',
    substackUrl: 'https://hannliew.substack.com/p/singapore-science-and-engineering',
    tags: ['Physics']
  },
];

const Scholastic = () => {
  return <BlogCarousel title="Scholastic Development" posts={scholasticPosts} />;
};

export default Scholastic;