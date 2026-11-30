import { ArrowUpRight } from "lucide-react";
import { site } from "@/content/site";
import CopyEmail from "./CopyEmail";
import ContactForm from "./ContactForm";

const links = [
  { label: "GitHub", href: site.links.github },
  { label: "LinkedIn", href: site.links.linkedin },
  { label: "LeetCode", href: site.links.leetcode },
  { label: "Resume (PDF)", href: site.links.resume },
];

export default function Contact() {
  // The form exists only when sending is actually configured; it never fakes a "sent" state.
  const formOn = Boolean(process.env.RESEND_API_KEY && process.env.CONTACT_TO_EMAIL);
  return (
    <section id="contact" aria-labelledby="contact-title" className="relative z-10 px-5 pt-40 pb-[30svh] md:px-[6vw]">
      <h2 id="contact-title" className="max-w-[52rem] text-[clamp(2.25rem,6vw,5.5rem)] leading-[0.95] font-semibold tracking-[-0.035em] text-balance">
        Building something that has to hold up? Write to me.
      </h2>
      <CopyEmail email={site.email} />
      <ul className="mt-8 flex flex-wrap gap-2">
        {links.map((l) => (
          <li key={l.label}>
            <a
              href={l.href}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-9 items-center gap-1 rounded-full border border-line px-3.5 text-sm text-ink transition-colors hover:border-quiet"
            >
              {l.label}
              <ArrowUpRight className="size-3.5 text-quiet" aria-hidden="true" />
            </a>
          </li>
        ))}
      </ul>
      {formOn ? <ContactForm /> : null}
    </section>
  );
}
