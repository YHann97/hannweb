// components/BlogCarousel.tsx
'use client';

import React, { useCallback } from 'react';
import Image from 'next/image';

interface BlogPost {
  id: string;
  title: string;
  excerpt: string;
  imageUrl: string;
  substackUrl: string;
  tags: string[];
}

interface BlogCarouselProps {
  title: string;
  posts: BlogPost[];
}

const BlogCarousel: React.FC<BlogCarouselProps> = ({ title, posts }) => {
  const handleNextSlide = useCallback((e: React.MouseEvent<HTMLAnchorElement>, targetId: string) => {
    e.preventDefault();
    const element = document.getElementById(targetId);
    if (element) {
      element.scrollIntoView({ 
        behavior: 'smooth', 
        block: 'nearest',
        inline: 'center' 
      });
    }
  }, []);

  return (
    <section className="py-4 bg-base-100">
      <header className="bg-base-100">
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          <h1 className="text-3xl font-serif tracking-tight text-gray-900">{title}</h1>
        </div>
      </header>
      <div className="container mx-auto px-4">
        {/* Main Carousel Container */}
        <div className="carousel carousel-center w-full p-4 space-x-4 rounded-box shadow-xl border border-black">
          {posts.map((post, index) => {
            const nextSlideIndex = (index + 1) % posts.length;
            const nextSlideId = posts[nextSlideIndex].id;
            const isLastSlide = index === posts.length - 1;

            return (
              <div key={post.id} id={post.id} className="carousel-item relative w-full">
                {/* Card for the Blog Post */}
                <div className="card w-full lg:card-side bg-base-100">
                  <figure className="lg:w-1/2 relative h-64 lg:h-[375px] rounded-2xl">
                    <Image 
                      src={post.imageUrl} 
                      alt={`Illustration for ${post.title}`} 
                      fill 
                      className="object-cover"
                      loading={index === 0 ? 'eager' : 'lazy'}
                      priority={index === 0}
                    />
                  </figure>
                  <div className="card-body lg:w-1/2">
                    <h3 className="card-title text-2xl font-serif font-normal italic">
                      {post.title}
                    </h3>
                    <div className="flex flex-wrap gap-2 mb-3">
                        {post.tags.map((tag) => (
                          <span key={tag} className="badge badge-md sm:badge-sm badge-primary font-sans text-black tracking-wide">
                            {tag}
                          </span>
                        ))}
                      </div>
                    <p className="text-md font-serif font-extralight">{post.excerpt}</p>
                    <div className="card-actions justify-end mt-4">
                      <a 
                        href={post.substackUrl} 
                        target="_blank" 
                        rel="noopener noreferrer" 
                        className="btn sm:btn-md md:btn-md lg:btn-lg rounded-full font-sans font-medium btn-primary text-black"
                      >
                        Read on Substack
                      </a>
                      {posts.length > 1 && (
                        <a 
                          href={`#${nextSlideId}`}
                          onClick={(e) => handleNextSlide(e, nextSlideId)}
                          className="btn sm:btn-md md:btn-md lg:btn-lg btn-circle btn-outline border-black hover:btn-primary hover:border-primary hover:scale-105 active:scale-95 transition-all duration-200"
                          aria-label={isLastSlide ? 'Return to first slide' : 'Next slide'}
                        >
                          {isLastSlide ? '←' : '→'}
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default BlogCarousel;