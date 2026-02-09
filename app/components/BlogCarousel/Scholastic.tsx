// components/Scholastic.tsx

import React from 'react';
import BlogCarousel from './BlogCarouselV2';

const scholasticPosts = [
  {
    id: 'scholar1',
    title: 'NUS Science Research Programme',
    excerpt: 'At the beginning of the year, around February or so, I signed up for a science research programme with the National University of Singapore. Delightfully, I managed to secure a spot in the programme, and was the sole participant from my school in the programme. Excitement fuelled the months ahead, as it was my first dip in the field of research.',
    imageUrl: '/img/ProfPic.jpg',
    substackUrl: 'https://hannliew.substack.com/p/nus-science-research-programme',
  },
  {
    id: 'scholar2',
    title: 'Singapore International STEM Innovation Challenge (SISTEMIC)',
    excerpt: 'With "International" in its title, the participants of SISTEMIC come from all around. From United Kingdom, Australia to Japan, the event hosted a diverse group of students, allowing for significant exchanges of culture and traditions.',
    imageUrl: '/img/SISTEMICGroup.jpg',
    substackUrl: 'https://hannliew.substack.com/p/singapore-international-stem-innovation',
  },
  {
    id: 'scholar3',
    title: 'Singapore Science and Engineering Fair',
    excerpt: "It has been sometime since we last met in Prof Nikolai's lab for magnetic nanoparticles experiments. Both the teams from Temasek JC and Raffles Institution made it to the finals for SSEF 2025.",
    imageUrl: '/img/SSEF.jpg',
    substackUrl: 'https://hannliew.substack.com/p/singapore-science-and-engineering',
  },
  {
    id: 'scholar4',
    title: 'Behavioral Economics',
    excerpt: 'Governments want to introduce policies that can manipulate economic agents in the direction favoured. Neo-classical economists believe that agents are rational and selfish, and aim to maximise utility. These economic agent do not care of reputation loss, social norms, allowing for mathematical models/theories to be tested with empirical data.',
    imageUrl: '/img/SIAPlane.jpg',
    substackUrl: 'https://hannliew.substack.com/p/behavioural-economics',
  },
  {
    id: 'scholar5',
    title: "Saint Andrew's Got Talent",
    excerpt: 'Coming to Singapore, it really challenged me to go beyond what I was familiar with. From staying in a new dorm, to meeting new people/community, to pushing myself to try new experiences that I would have been too shy in the past.',
    imageUrl: '/img/SAGT.jpg',
    substackUrl: 'https://hannliew.substack.com/p/saint-andrews-got-talent',
  },
];

const Scholastic = () => {
  return <BlogCarousel title="Scholastic Development" posts={scholasticPosts} />;
};

export default Scholastic;