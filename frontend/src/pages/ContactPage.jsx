import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  Clock,
  Mail,
  MapPin,
  Phone,
  PhoneCall,
  Send,
} from 'lucide-react';
import { api } from '../services/api';
import useLiveRefresh from '../hooks/useLiveRefresh';
import PublicNavbar from '../components/PublicNavbar';
import AuthSlideDrawer from '../components/AuthSlideDrawer';
import AiChatbot from '../components/AiChatbot';
import SiteFooter from '../components/SiteFooter';
import '../styles/HomePage.css';
import '../styles/PublicPages.css';

const TOPICS = [
  'General Support',
  'Road Blockage / Highway Inquiry',
  'Logistics Company Onboarding',
  'Warehouse & Depot Coordination',
  'District / State Admin Access',
  'Emergency Relief Coordination',
  'Technical Feedback',
];

const STATES = [
  'Assam',
  'Arunachal Pradesh',
  'Meghalaya',
  'Nagaland',
  'Manipur',
  'Mizoram',
  'Tripura',
  'Sikkim',
  'Other',
];

export default function ContactPage() {
  const [offices, setOffices] = useState([]);
  const [faqs, setFaqs] = useState([]);
  const [loadingMeta, setLoadingMeta] = useState(true);
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    state: 'Assam',
    topic: 'General Support',
    message: '',
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [receipt, setReceipt] = useState(null);
  const [openFaq, setOpenFaq] = useState(0);

  const loadDirectory = useCallback(() => {
    Promise.all([api.getOffices(), api.getFaqs()])
      .then(([offRes, faqRes]) => {
        setOffices(offRes.offices || []);
        setFaqs(faqRes.faqs || []);
      })
      .catch(() => {})
      .finally(() => setLoadingMeta(false));
  }, []);

  useEffect(() => {
    loadDirectory();
  }, [loadDirectory]);

  useLiveRefresh(loadDirectory, 30000);

  const hq = offices.find((o) => o.isHQ) || offices[0] || null;

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const res = await api.submitContact(form);
      setReceipt(res.inquiry || { id: 'RECEIVED', topic: form.topic, state: form.state });
      setForm({
        name: '',
        email: '',
        phone: '',
        state: 'Assam',
        topic: 'General Support',
        message: '',
      });
    } catch (err) {
      setError(err.message || 'Could not send message right now. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="gov-page">
      <PublicNavbar />

      <section className="pub-hero is-contact">
        <div className="gov-wrap pub-hero-inner">
          <div className="pub-eyebrow">
            <PhoneCall size={13} /> Regional Helpdesk &amp; Support
          </div>
          <h1>Contact the NER Logistics Operations Desk</h1>
          <p>
            Need help with route advisories, fleet onboarding, warehouse coordination, or reporting a highway issue?
            Reach our Guwahati headquarters or any of our regional desks directly.
          </p>
          <div className="pub-hero-actions">
            <a href={`tel:${(hq?.phone || '').replace(/\s+/g, '')}`} className="btn btn-primary" style={{ background: '#14b8a6', color: '#052e2b', fontWeight: 800 }}>
              <Phone size={15} /> {hq?.phone || 'Call Operations Desk'}
            </a>
            <Link to="/emergency/dashboard" className="btn btn-outline" style={{ borderColor: 'rgba(253,186,116,0.7)', color: '#ffedd5', background: 'rgba(194,65,12,0.28)' }}>
              <AlertTriangle size={15} /> 24×7 Emergency Console
            </Link>
          </div>
        </div>
      </section>

      <section className="pub-section">
        <div className="gov-wrap pub-contact-layout">
          {/* Contact Form */}
          <div className="pub-form-card">
            <div className="pub-form-head">
              <h2>Send a Message</h2>
              <p>Saved directly to our Regional Operations Desk with a tracking reference ID.</p>
            </div>
            <div className="pub-form-body">
              {receipt ? (
                <div className="pub-success-box">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 800, fontSize: 16 }}>
                    <CheckCircle2 size={20} color="#16a34a" /> Message Received!
                  </div>
                  <div style={{ fontSize: 13.5 }}>
                    Reference ID: <strong className="mono">{receipt.id}</strong> · Topic: <strong>{receipt.topic}</strong> ({receipt.state})
                  </div>
                  <div style={{ fontSize: 12.8, color: '#166534' }}>
                    Thank you for reaching out. Our regional desk will follow up on your email shortly.
                  </div>
                  <div>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      style={{ background: '#15803d', marginTop: 4 }}
                      onClick={() => setReceipt(null)}
                    >
                      Send Another Message
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmit} style={{ display: 'grid', gap: 13 }}>
                  <div className="pub-grid-2" style={{ gap: 12 }}>
                    <div className="pub-field">
                      <label htmlFor="c-name">Full Name *</label>
                      <input
                        id="c-name"
                        className="input"
                        required
                        value={form.name}
                        onChange={(e) => setForm({ ...form, name: e.target.value })}
                        placeholder="e.g. Rajesh Baruah"
                      />
                    </div>
                    <div className="pub-field">
                      <label htmlFor="c-email">Email Address *</label>
                      <input
                        id="c-email"
                        type="email"
                        className="input"
                        required
                        value={form.email}
                        onChange={(e) => setForm({ ...form, email: e.target.value })}
                        placeholder="you@organization.in"
                      />
                    </div>
                  </div>

                  <div className="pub-grid-2" style={{ gap: 12 }}>
                    <div className="pub-field">
                      <label htmlFor="c-phone">Phone Number</label>
                      <input
                        id="c-phone"
                        className="input"
                        value={form.phone}
                        onChange={(e) => setForm({ ...form, phone: e.target.value })}
                        placeholder="+91 98XXX XXXXX"
                      />
                    </div>
                    <div className="pub-field">
                      <label htmlFor="c-state">State / Region</label>
                      <select
                        id="c-state"
                        className="select"
                        value={form.state}
                        onChange={(e) => setForm({ ...form, state: e.target.value })}
                      >
                        {STATES.map((s) => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="pub-field">
                    <label htmlFor="c-topic">Topic</label>
                    <select
                      id="c-topic"
                      className="select"
                      value={form.topic}
                      onChange={(e) => setForm({ ...form, topic: e.target.value })}
                    >
                      {TOPICS.map((t) => (
                        <option key={t} value={t}>{t}</option>
                      ))}
                    </select>
                  </div>

                  <div className="pub-field">
                    <label htmlFor="c-msg">Your Message *</label>
                    <textarea
                      id="c-msg"
                      className="textarea"
                      rows={5}
                      required
                      minLength={10}
                      value={form.message}
                      onChange={(e) => setForm({ ...form, message: e.target.value })}
                      placeholder="Share route name, shipment ID, district, or how we can help..."
                    />
                  </div>

                  {error && <div className="alert-banner">{error}</div>}

                  <button type="submit" disabled={busy} className="btn btn-primary" style={{ background: '#0f766e', justifyContent: 'center', padding: '11px 16px' }}>
                    <Send size={15} /> {busy ? 'Sending…' : 'Submit Message'}
                  </button>
                </form>
              )}
            </div>
          </div>

          {/* Regional Desks */}
          <div style={{ display: 'grid', gap: 14 }}>
            <div>
              <h2 style={{ margin: '0 0 4px', fontSize: 20, fontWeight: 800, color: '#0f172a' }}>Regional Offices</h2>
              <p style={{ margin: 0, fontSize: 13.2, color: '#64748b' }}>Direct coordination hubs across North East India.</p>
            </div>
            {loadingMeta && offices.length === 0 ? (
              <div className="pub-info-card">Loading regional offices from MongoDB Atlas…</div>
            ) : offices.map((office) => (
              <div
                key={office.id || office.city}
                className="pub-office-card"
                style={{ '--office-col': office.accent }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <h3>{office.city}</h3>
                  <span style={{ fontSize: 11, fontWeight: 700, color: office.accent, background: `${office.accent}14`, padding: '2px 8px', borderRadius: 999 }}>
                    {office.state}
                  </span>
                </div>
                <div className="pub-office-row"><MapPin size={13} /> <span>{office.address}</span></div>
                <div className="pub-office-row"><Phone size={13} /> <span>{office.phone}</span></div>
                <div className="pub-office-row"><Mail size={13} /> <span>{office.email}</span></div>
                <div className="pub-office-row"><Clock size={13} /> <span>{office.hours}</span></div>
              </div>
            ))}

            <div className="pub-office-card" style={{ '--office-col': '#c2410c', background: '#fff7ed', borderColor: '#fed7aa' }}>
              <h3 style={{ color: '#9a3412', display: 'flex', alignItems: 'center', gap: 6 }}>
                <AlertTriangle size={16} /> Monsoon &amp; Highway Emergency Desk
              </h3>
              <p style={{ margin: 0, fontSize: 12.8, color: '#9a3412', lineHeight: 1.5 }}>
                For live landslides, washed-out bridges, or urgent medicine dispatch, use the Emergency Response Console for immediate tracking.
              </p>
              <Link to="/citizen/dashboard" style={{ fontSize: 12.5, fontWeight: 800, color: '#c2410c', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                Report via Citizen Portal <ArrowRight size={13} />
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="pub-section is-alt">
        <div className="gov-wrap" style={{ maxWidth: 880 }}>
          <div className="pub-section-head">
            <h2>Quick Answers</h2>
            <p>Common questions from transporters, officers, and residents.</p>
          </div>
          <div style={{ display: 'grid', gap: 10 }}>
            {loadingMeta && faqs.length === 0 ? (
              <div className="pub-info-card">Loading FAQs…</div>
            ) : faqs.map((item, idx) => (
              <div key={item.id || item.q} className="pub-faq-item">
                <button
                  type="button"
                  className="pub-faq-q"
                  onClick={() => setOpenFaq(openFaq === idx ? -1 : idx)}
                >
                  <span>{item.q}</span>
                  <ChevronDown
                    size={16}
                    style={{
                      transform: openFaq === idx ? 'rotate(180deg)' : 'rotate(0deg)',
                      transition: 'transform 0.2s ease',
                      flexShrink: 0,
                    }}
                  />
                </button>
                {openFaq === idx && <div className="pub-faq-a">{item.a}</div>}
              </div>
            ))}
          </div>
        </div>
      </section>

      <SiteFooter />
      <AuthSlideDrawer />
      <AiChatbot />
    </div>
  );
}
