const nextConfig = {
  ...(process.env.PONDROOT_LOCAL_BUILD_DIR ? { distDir: process.env.PONDROOT_LOCAL_BUILD_DIR } : {}),
};

export default nextConfig;
