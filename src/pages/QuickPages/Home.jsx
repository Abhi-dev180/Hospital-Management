import { lazy, Suspense } from 'react';
import { motion } from 'framer-motion';
import HomeHero from '../../components/QuickLinks/HomeHero';
import HomeStats from '../../components/QuickLinks/HomeStats';

const HomeDoctorsCarousel = lazy(() => import('../../components/QuickLinks/HomeDoctorsCarousel'));
const HMSIntegrationAnimation = lazy(() => import('../../components/QuickLinks/HMSIntegrationAnimation'));
const HomePracticeAreas = lazy(() => import('../../components/QuickLinks/HomePracticeAreas'));
const HomeHospitalLocator = lazy(() => import('../../components/QuickLinks/HomeHospitalLocator'));
const HomeLabCatalogue = lazy(() => import('../../components/QuickLinks/HomeLabCatalogue'));
const HomeHealthPackages = lazy(() => import('../../components/QuickLinks/HomeHealthPackages'));
const HomeTestimonials = lazy(() => import('../../components/QuickLinks/HomeTestimonials'));
const PublicFeedbackForm = lazy(() => import('../../components/portal/PublicFeedbackForm'));
const HomeFAQ = lazy(() => import('../../components/QuickLinks/HomeFAQ'));

const Reveal = ({ children, delay = 0 }) => (
  <motion.div
    initial={{ opacity: 0, y: 28 }}
    whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true, amount: 0.12 }}
    transition={{ duration: 0.55, delay, ease: [0.22, 1, 0.36, 1] }}
  >
    {children}
  </motion.div>
);

export default function Home() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 overflow-x-hidden">
      {/* 1. Hero Banner */}
      <HomeHero />

      {/* 2. Key Stats Bar */}
      <Reveal>
        <HomeStats />
      </Reveal>

      {/* 3. Top Specialist Doctors Carousel */}
      <Reveal delay={0.05}>
        <HomeDoctorsCarousel />
      </Reveal>

      {/* 4. Deep HMS Integration Animation */}
      <Reveal>
        <section className="py-12 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
          <HMSIntegrationAnimation />
        </section>
      </Reveal>

      {/* 5. Specialization Practice Areas */}
      <Reveal>
        <HomePracticeAreas />
      </Reveal>

      {/* 6. Interactive Hospital Network Locator & City Filter */}
      <Reveal>
        <HomeHospitalLocator />
      </Reveal>

      {/* 7. Diagnostic Lab Tests Catalogue with Original vs Discounted Pricing */}
      <Reveal>
        <HomeLabCatalogue />
      </Reveal>

      {/* 7. Health Packages & Video Showcase */}
      <Reveal>
        <HomeHealthPackages />
      </Reveal>

      {/* 8. Patient Reviews */}
      <Reveal>
        <HomeTestimonials />
      </Reveal>

      {/* 9. Frequently Asked Questions */}
      <Reveal>
        <HomeFAQ />
      </Reveal>

      {/* 10. Public Feedback Form */}
      <Reveal>
        <PublicFeedbackForm />
      </Reveal>
    </div>
  );
}
