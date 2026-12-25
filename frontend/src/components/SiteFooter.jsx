import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Mail, MapPin, Phone } from 'lucide-react';

import { api } from '../services/api';

const COVERED_STATES = [
  'Assam',
  'Arunachal Pradesh',
  'Meghalaya',
  'Nagaland',
  'Manipur',
  'Mizoram',
  'Tripura',
  'Sikkim',
];

export default function SiteFooter() {
  const [email, setEmail] = useState('');
  const [subMsg, setSubMsg] = useState('');
  const [subErr, setSubErr] = useState('');
  const [subBusy, setSubBusy] = useState(false);

  async function handleSubscribe(e) {
    e.preventDefault();
    if (!email.trim()) return;
    setSubBusy(true);
    setSubErr('');
    setSubMsg('');
    try {
      const res = await api.subscribeAdvisory(email.trim());
      setSubMsg(res.message || 'Saved to advisory list.');
      setEmail('');
    } catch (err) {
      setSubErr(err.message || 'Could not subscribe right now.');
    } finally {
      setSubBusy(false);
    }
  }

  return (
    <footer className="site-footer">
      <div className="site-footer-inner">
        <div className="site-footer-grid">
          {/* Brand & Contact Column */}
          <div>
            <Link to="/" className="sf-brand">
              <svg width="34" height="28" viewBox="0 0 58 40" fill="none" aria-hidden="true">
                <path d="M4 32L20 9L31 23L39 14L54 32" stroke="#f8fafc" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M10 34C22 28 30 22 48 14" stroke="#2dd4bf" strokeWidth="3" strokeLinecap="round" />
                <path d="M15 36C27 32 34 26 52 24" stroke="#60a5fa" strokeWidth="3" strokeLinecap="round" />
              </svg>
              <div>
                <div className="sf-brand-name">NER Logistics Network</div>
                <div className="sf-brand-sub">Regional Transport &amp; Connectivity Portal</div>
              </div>
            </Link>

            <p className="sf-about">
              Designed to help transport teams, district officers, and citizens check road conditions,
              track essential supplies, and coordinate safer travel across India&apos;s eight North Eastern states.
            </p>

            <div className="sf-contact-list">
              <div><MapPin size={13} /> Regional Operations Desk, Dispur, Guwahati — 781006</div>
              <div><Mail size={13} /> helpdesk@nerlogistics.in</div>
              <div><Phone size={13} /> +91 361 200 4500 (Mon–Sat, 9 AM – 6 PM IST)</div>
            </div>
          </div>

          {/* Operations Links */}
          <div>
            <h4 className="sf-col-title">Operations</h4>
            <ul className="sf-links">
              <li><Link to="/dashboard">Regional Overview</Link></li>
              <li><Link to="/map">Interactive Road Map</Link></li>
              <li><Link to="/shipments">Shipments &amp; Fleet</Link></li>
              <li><Link to="/warehouse">Warehouses &amp; Stock</Link></li>
              <li><Link to="/emergencies">Emergency Response</Link></li>
              <li><Link to="/driver">Driver Companion</Link></li>
            </ul>
          </div>

          {/* Tools & Governance */}
          <div>
            <h4 className="sf-col-title">Planning &amp; Tools</h4>
            <ul className="sf-links">
              <li><Link to="/accessibility">Accessibility Index</Link></li>
              <li><Link to="/risk-ai">Weather &amp; Risk Watch</Link></li>
              <li><Link to="/interactive">Interactive Feature Lab</Link></li>
              <li><Link to="/reports">Reports &amp; Exports</Link></li>
              <li><Link to="/super-admin/dashboard">System Administration</Link></li>
              <li><Link to="/citizen">Public Tracking Portal</Link></li>
            </ul>
          </div>

          {/* Coverage & Advisory Updates */}
          <div>
            <h4 className="sf-col-title">States Covered</h4>
            <div className="sf-state-pills">
              {COVERED_STATES.map((st) => (
                <Link key={st} to="/state/dashboard" className="sf-state-pill">
                  {st}
                </Link>
              ))}
            </div>

            <div className="sf-news-box">
              <div className="sf-news-title">Road Advisory Updates</div>
              {subMsg ? (
                <div className="sf-news-ok">
                  <CheckCircle2 size={14} /> {subMsg}
                </div>
              ) : (
                <form onSubmit={handleSubscribe} className="sf-news-form">
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@organization.in"
                    aria-label="Email address for road advisories"
                  />
                  <button type="submit" disabled={subBusy} aria-label="Subscribe">
                    <ArrowRight size={14} />
                  </button>
                </form>
              )}
              {subErr && <div style={{ fontSize: 11, color: '#fca5a5', marginTop: 6 }}>{subErr}</div>}
            </div>
          </div>
        </div>

        {/* Bottom Copyright & Utility Strip */}
        <div className="sf-bottom">
          <div className="sf-copy">
            &copy; {new Date().getFullYear()} <strong>NER Logistics Network</strong>. Crafted for North East India connectivity planning.
            <span className="sf-note"> · Powered by MongoDB Atlas</span>
          </div>

          <div className="sf-bottom-links">
            <Link to="/architecture">Architecture</Link>
            <Link to="/deployment">Deployment</Link>
            <Link to="/roadmap">Roadmap</Link>
            <Link to="/rbac">Roles &amp; Access</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
