'use client';

import { useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { paletteOf } from '@/lib/dyes';
import Cover from './Cover';

const SORTS = [['newest', 'Newest'], ['oldest', 'Oldest'], ['popular', 'Popular'], ['relevant', 'Relevant']];

const SPANS = ['w7', 'w5', 'w4', 'w4', 'w4', 'w5', 'w7', 'w6', 'w6'];

export default function ThreadGrid({ threads, themes }) {
  const [active, setActive] = useState('All');
  const [sort, setSort] = useState('newest');
  const [query, setQuery] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const search = useRef(null);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase().replace(/\s+/g, ' ');
    const at = (t) => t.title.toLowerCase().replace(/\s+/g, ' ').indexOf(q);
    const newest = (a, b) => b.date.localeCompare(a.date);
    const by = {
      newest,
      oldest: (a, b) => a.date.localeCompare(b.date),
      popular: (a, b) => b.pop - a.pop || newest(a, b),
      relevant: (a, b) => at(a) - at(b) || newest(a, b), // titles that match earliest come first
    };
    return threads
      .filter((t) => (active === 'All' || t.category === active) && (!from || t.date >= from) && (!to || t.date <= to))
      .filter((t) => !q || at(t) >= 0) // strict: the title must contain exactly what was typed, in any case
      .sort(by[sort]);
  }, [active, threads, sort, query, from, to]);

  const pick = (id) => {
    setSort(id);
    if (id === 'relevant' && !query) search.current?.focus();
  };

  return (
    <>
      <div className="chips" role="group" aria-label="Filter threads by dye">
        <button className={'chip' + (active === 'All' ? ' is-on' : '')} onClick={() => setActive('All')} aria-pressed={active === 'All'}>
          All <em>{threads.length}</em>
        </button>
        {themes.map((c) => (
          <button key={c.name} className={'chip' + (active === c.name ? ' is-on' : '')} onClick={() => setActive(c.name)} aria-pressed={active === c.name} title={c.line}>
            <i style={{ background: paletteOf(c.dye).bg, boxShadow: `inset 0 0 0 3px ${paletteOf(c.dye).c1}` }} />
            {c.name} <em>{threads.filter((t) => t.category === c.name).length}</em>
          </button>
        ))}
      </div>

      <div className="sortbar">
        <div className="sorts" role="group" aria-label="Order threads">
          {SORTS.map(([id, label]) => (
            <button key={id} className={'chip' + (sort === id ? ' is-on' : '')} onClick={() => pick(id)} aria-pressed={sort === id}>{label}</button>
          ))}
        </div>
        <input ref={search} type="search" value={query} onChange={(e) => { setQuery(e.target.value); setSort(e.target.value ? 'relevant' : 'newest'); }} placeholder="Search by title" aria-label="Search by title" />
        <label>From <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} /></label>
        <label>To <input type="date" value={to} onChange={(e) => setTo(e.target.value)} /></label>
      </div>
      <p className="sort-note" aria-live="polite">
        {shown.length === 0 ? 'No threads match. Try another title or a wider date range.' : sort === 'relevant' && !query ? 'Type part of a title to search.' : ''}
      </p>

      <ol className="cloth" key={active + sort}>
        {shown.map((t, i) => {
          const d = paletteOf(t.dye);
          return (
            <li
              key={t.slug}
              className={'swatch ' + SPANS[i % SPANS.length]}
              style={{ '--sw-bg': d.bg, '--sw-c1': d.c1, '--sw-fg': d.fg, '--sw-hi': d.c2, animationDelay: `${Math.min(i, 8) * 50}ms` }}
            >
              <div className="sw-art"><Cover motif={t.motif} dye={t.dye} cover={t.cover} /></div>
              <div className="sw-body">
                <p className="sw-meta">
                  <span>No. {t.number}</span>
                  <time dateTime={t.date}>{t.dateLabel}</time>
                </p>
                <h3 className="sw-title">
                  <Link href={`/threads/${t.slug}/`}>{t.title}</Link>
                </h3>
                <p className="sw-excerpt">{t.excerpt}</p>
                <p className="sw-foot">{t.category} <span aria-hidden="true">/</span> {t.minutes} min read</p>
              </div>
              <span className="sw-fringe" aria-hidden="true" />
            </li>
          );
        })}
      </ol>
    </>
  );
}
