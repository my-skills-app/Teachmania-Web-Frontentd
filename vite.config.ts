import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';
import {handleLoginHttp} from './api/login';
import {handleAllCoursesHttp} from './api/all-courses';
import {handleCourseInfoHttp} from './api/course-info';
import {handleCourseImageHttp} from './api/course-image';
import {handleLiveClassHttp} from './api/live-class';
import {handleProfileHttp} from './api/profile';
import {handleNotificationsHttp} from './api/notifications';
import {handleCategoryMixedHttp} from './api/category-mixed';
import {handleMyCoursesHttp} from './api/my-courses';
import {handlePdfProxyHttp} from './api/pdf-proxy';
import {handleSuperStreamHttp} from './api/super-stream';

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      {
        name: 'kgs-api-proxy',
        configureServer(server) {
          server.middlewares.use('/api/login', (req, res, next) => {
            if (!req.url || req.url === '/' || req.url.startsWith('/?')) {
              void handleLoginHttp(req, res);
              return;
            }
            next();
          });
          server.middlewares.use('/api/all-courses', (req, res, next) => {
            if (!req.url || req.url === '/' || req.url.startsWith('/?')) {
              void handleAllCoursesHttp(req, res);
              return;
            }
            next();
          });
          server.middlewares.use('/api/course-info', (req, res, next) => {
            if (!req.url || req.url === '/' || req.url.startsWith('/?')) {
              void handleCourseInfoHttp(req, res);
              return;
            }
            next();
          });
          server.middlewares.use('/api/course-image', (req, res, next) => {
            if (!req.url || req.url === '/' || req.url.startsWith('/?')) {
              void handleCourseImageHttp(req, res);
              return;
            }
            next();
          });
          server.middlewares.use('/api/live-class', (req, res, next) => {
            if (!req.url || req.url === '/' || req.url.startsWith('/?')) {
              void handleLiveClassHttp(req, res);
              return;
            }
            next();
          });
          server.middlewares.use('/api/profile', (req, res, next) => {
            if (!req.url || req.url === '/' || req.url.startsWith('/?')) {
              void handleProfileHttp(req, res);
              return;
            }
            next();
          });
          server.middlewares.use('/api/notifications', (req, res, next) => {
            if (!req.url || req.url === '/' || req.url.startsWith('/?')) {
              void handleNotificationsHttp(req, res);
              return;
            }
            next();
          });
          server.middlewares.use('/api/category-mixed', (req, res, next) => {
            if (!req.url || req.url === '/' || req.url.startsWith('/?')) {
              void handleCategoryMixedHttp(req, res);
              return;
            }
            next();
          });
          server.middlewares.use('/api/my-courses', (req, res, next) => {
            if (!req.url || req.url === '/' || req.url.startsWith('/?')) {
              void handleMyCoursesHttp(req, res);
              return;
            }
            next();
          });
          server.middlewares.use('/api/pdf-proxy', (req, res, next) => {
            if (!req.url || req.url === '/' || req.url.startsWith('/?')) {
              void handlePdfProxyHttp(req, res);
              return;
            }
            next();
          });
          server.middlewares.use('/api/super-stream', (req, res, next) => {
            if (!req.url || req.url === '/' || req.url.startsWith('/?')) {
              void handleSuperStreamHttp(req, res);
              return;
            }
            next();
          });
        },
        configurePreviewServer(server) {
          server.middlewares.use('/api/login', (req, res, next) => {
            if (!req.url || req.url === '/' || req.url.startsWith('/?')) {
              void handleLoginHttp(req, res);
              return;
            }
            next();
          });
          server.middlewares.use('/api/all-courses', (req, res, next) => {
            if (!req.url || req.url === '/' || req.url.startsWith('/?')) {
              void handleAllCoursesHttp(req, res);
              return;
            }
            next();
          });
          server.middlewares.use('/api/course-info', (req, res, next) => {
            if (!req.url || req.url === '/' || req.url.startsWith('/?')) {
              void handleCourseInfoHttp(req, res);
              return;
            }
            next();
          });
          server.middlewares.use('/api/course-image', (req, res, next) => {
            if (!req.url || req.url === '/' || req.url.startsWith('/?')) {
              void handleCourseImageHttp(req, res);
              return;
            }
            next();
          });
          server.middlewares.use('/api/live-class', (req, res, next) => {
            if (!req.url || req.url === '/' || req.url.startsWith('/?')) {
              void handleLiveClassHttp(req, res);
              return;
            }
            next();
          });
          server.middlewares.use('/api/profile', (req, res, next) => {
            if (!req.url || req.url === '/' || req.url.startsWith('/?')) {
              void handleProfileHttp(req, res);
              return;
            }
            next();
          });
          server.middlewares.use('/api/notifications', (req, res, next) => {
            if (!req.url || req.url === '/' || req.url.startsWith('/?')) {
              void handleNotificationsHttp(req, res);
              return;
            }
            next();
          });
          server.middlewares.use('/api/category-mixed', (req, res, next) => {
            if (!req.url || req.url === '/' || req.url.startsWith('/?')) {
              void handleCategoryMixedHttp(req, res);
              return;
            }
            next();
          });
          server.middlewares.use('/api/my-courses', (req, res, next) => {
            if (!req.url || req.url === '/' || req.url.startsWith('/?')) {
              void handleMyCoursesHttp(req, res);
              return;
            }
            next();
          });
          server.middlewares.use('/api/pdf-proxy', (req, res, next) => {
            if (!req.url || req.url === '/' || req.url.startsWith('/?')) {
              void handlePdfProxyHttp(req, res);
              return;
            }
            next();
          });
          server.middlewares.use('/api/super-stream', (req, res, next) => {
            if (!req.url || req.url === '/' || req.url.startsWith('/?')) {
              void handleSuperStreamHttp(req, res);
              return;
            }
            next();
          });
        },
      },
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
