import { motion } from "motion/react";
import SectionHeading from "./SectionHeading";
import { interests, profile } from "../data/profile";

const facts = [
  { label: "Based in", value: profile.location },
  { label: "Focus", value: "Frontend and React development, MERN Stack Application Development" },
  { label: "Learning", value: "Typescript, Next.js, Data Structures and Algorithms" },
];

export default function About() {
  return (
    <section id="about" aria-labelledby="about-title" className="scroll-mt-20 py-16 sm:py-20">
      <div className="container-page">
        <SectionHeading id="about-title" eyebrow="About" title="A bit about me" />

        <div className="grid gap-10 lg:grid-cols-[1.4fr_1fr]">
          <motion.div
            className="min-w-0 space-y-4 leading-relaxed text-muted"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.5, ease: "easeOut" }}
          >
           <p>
  My journey into web development began with a simple interest in turning ideas into something people can use. With an engineering background, I naturally enjoy breaking complex problems into smaller, manageable solutions.
</p>
<p>
  Today, I build full-stack applications using the MERN stack, working across React interfaces, Express APIs, and MongoDB databases. Through projects like Task Bloom and Stampora, I&apos;ve explored AI integration, authentication, state management, and complete application workflows.
</p>
<p>
  I believe good software should not only work well but also feel effortless to use. I&apos;m passionate about learning, building, and creating digital experiences that make everyday tasks simpler.
</p>
          </motion.div>

          <motion.div
            className="min-w-0 rounded-2xl border border-line bg-card p-6"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.5, delay: 0.1, ease: "easeOut" }}
          >
            <dl className="space-y-4">
              {facts.map((fact) => (
                <div key={fact.label}>
                  <dt className="text-xs font-semibold uppercase tracking-widest text-accent">{fact.label}</dt>
                  <dd className="mt-1 text-sm text-ink">{fact.value}</dd>
                </div>
              ))}
            </dl>

            <h3 className="mb-3 mt-6 text-xs font-semibold uppercase tracking-widest text-accent">Interests</h3>
            <ul className="flex flex-wrap gap-2">
              {interests.map((interest) => (
                <li key={interest} className="chip">
                  {interest}
                </li>
              ))}
            </ul>
          </motion.div>
        </div>
      </div>
    </section>
  );
}