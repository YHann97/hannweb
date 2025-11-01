/** @type {import('next').NextConfig} */

const nextConfig = {
    images: {
        remotePatterns: [
          {
            protocol: 'https',
            hostname: 'substackcdn.com', // Replace with your image host
            port: '', // Leave empty if no specific port
            pathname: 'image/fetch/', // Adjust the path as needed
          },
        ],
      },
};
export default nextConfig;