import React from 'react';

const HeroV1 = () => {
  return (

<div
  className="hero min-h-screen"
  style={{
    backgroundImage: "url(/img/IntroPicV2.png)",
  }}>
  <div className="hero-content text-info-content text-center">
    <div className="max-w-md">
      <h1 className="mb-5 text-9xl font-serif text-black">Hann Liew</h1>
      <p className="mb-5 text-base font-sans font-light text-black">
        Always Making and Learning | Student
      </p>
      <button className="btn sm:btn-md md:btn-md lg:btn-lg rounded-full font-sans btn-outline text-black"><a href="/portfolio">Learn More</a></button>
    </div>
  </div>
</div>
 );
};

export default HeroV1;