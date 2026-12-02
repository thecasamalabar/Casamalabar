import type { Metadata } from "next";
import { ArrowUpRight, Mail, MapPin, Phone } from "lucide-react";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Contact us",
  description:
    "Get in touch with Casamalabar for product, launch and general enquiries.",
};

export default function Contact() {
  return (
    <main id="main" className="container page-space contact-page">
      <div className="page-title">
        <p className="eyebrow">WE’RE HERE TO HELP</p>
        <h1>
          Get in touch.
          <br />
          <em>We’d love to hear from you.</em>
        </h1>
        <p>
          Have a question about Casamalabar, our spices or our upcoming launch?
          Reach out using the details below.
        </p>
      </div>
      <div className="contact-grid">
        <section className="contact-details" aria-label="Contact details">
          <a className="contact-card" href="mailto:thecasamalabar@gmail.com">
            <span className="contact-icon">
              <Mail aria-hidden="true" />
            </span>
            <span>
              <small>Email</small>
              <strong>thecasamalabar@gmail.com</strong>
              <span>For product and general enquiries</span>
            </span>
            <ArrowUpRight aria-hidden="true" className="contact-arrow" />
          </a>
          <a className="contact-card" href="tel:+919544751963">
            <span className="contact-icon">
              <Phone aria-hidden="true" />
            </span>
            <span>
              <small>Phone</small>
              <strong>+91 95447 51963</strong>
              <span>Call us for a conversation</span>
            </span>
            <ArrowUpRight aria-hidden="true" className="contact-arrow" />
          </a>
          <div className="contact-card contact-location">
            <span className="contact-icon">
              <MapPin aria-hidden="true" />
            </span>
            <span>
              <small>Our roots</small>
              <strong>Kerala, India</strong>
              <span>Inspired by the flavours of the Malabar coast</span>
            </span>
          </div>
        </section>
        <aside className="contact-aside">
          <p className="eyebrow">COMING SOON</p>
          <h2>Our little corner of Kerala is almost ready.</h2>
          <p>
            We’re putting care into every detail and look forward to welcoming
            you to Casamalabar soon.
          </p>
          <Link className="text-link" href="/about">
            Get to know our story <ArrowUpRight size={18} />
          </Link>
        </aside>
      </div>
    </main>
  );
}
