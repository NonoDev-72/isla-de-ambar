// Ilustraciones propias en SVG para las cartas de recurso. Cadenas fijas: no incluyen datos de usuario.
import { useId } from 'react';
import type { Res } from '../../../shared/core/types.ts';

const pine = (x: number, y: number, s: number, c: string) => `<path transform="translate(${x} ${y}) scale(${s})" fill="${c}" d="M0-22 9-9H5l8 11H4v6h-8V2h-9L-5-9h-4z"/>`;
const ear = (x: number, y: number, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><path stroke="#a36b12" stroke-width="1.600" d="M0 0v22"/><g fill="#fff0a8"><ellipse cy="-5" rx="2.600" ry="5"/><ellipse cx="-4" cy="1" rx="2.400" ry="4.600" transform="rotate(-28 -4 1)"/><ellipse cx="4" cy="1" rx="2.400" ry="4.600" transform="rotate(28 4 1)"/><ellipse cx="-4" cy="8" rx="2.400" ry="4.600" transform="rotate(-28 -4 8)"/><ellipse cx="4" cy="8" rx="2.400" ry="4.600" transform="rotate(28 4 8)"/></g></g>`;
const brick = (x: number, y: number, c: string) => `<rect x="${x}" y="${y}" width="17" height="8" rx="1.500" fill="${c}"/><path d="M${x + 2} ${y + 1.8}h13" stroke="#ffc09a" stroke-width="1.200" opacity=".7"/>`;
const sheep = (x: number, y: number, s: number) => `<g transform="translate(${x} ${y}) scale(${s})"><path stroke="#3a322c" stroke-width="2.600" d="M-6 6v9M6 6v9"/><path fill="#fffdf6" d="M-12 2a7 7 0 0 1 5-10 8 8 0 0 1 13-1 7 7 0 0 1 7 10 6 6 0 0 1-6 8H-7a6 6 0 0 1-5-7z"/><ellipse cx="13" cy="-3" rx="5" ry="6" fill="#3a322c"/><circle cx="14.500" cy="-4" r="1" fill="#fff"/></g>`;
const ART: Record<string, [string, string, string]> = {
  wood: ['#b9e3b1', '#5fae68', `<circle cx="63" cy="14" r="7" fill="#fff6c9"/><path fill="#3f8a50" d="M0 40q20-14 42-5t38-6v31H0z"/>${pine(14, 40, 1, '#2c6b42')}${pine(64, 39, 1.1, '#2c6b42')}${pine(30, 34, 0.8, '#3a7d4b')}<g transform="translate(40 49)"><rect x="-17" y="-5" width="34" height="10" rx="5" fill="#8a5730"/><circle cx="14" r="5" fill="#f0c88f"/><circle cx="14" r="2.500" fill="none" stroke="#a8703f"/></g>`],
  clay: ['#ffd9b0', '#f09a62', `<path fill="#c75f35" d="M0 38q14-20 32-8 18-18 48 4v26H0z"/><path fill="#a84a28" d="M0 48q30-12 80-2v14H0z"/>${brick(21, 45, '#d9693c')}${brick(40, 45, '#cf5d31')}${brick(30.5, 35.5, '#e27a4b')}`],
  wool: ['#cdeffa', '#8fd0ea', `<path fill="#9bd45f" d="M0 36q24-14 46-5t34-3v32H0z"/><path fill="#7dbd48" d="M0 49q36-9 80 0v11H0z"/><path fill="#fff" opacity=".85" d="M8 14a5 5 0 0 1 9-3 5 5 0 0 1 8 5H9z"/>${sheep(56, 34, 0.6)}${sheep(31, 41, 1)}`],
  grain: ['#fff1b8', '#ffd569', `<circle cx="17" cy="16" r="8" fill="#fffbe0"/><path fill="#e0a52c" d="M0 38q40-12 80 0v22H0z"/>${ear(22, 32)}${ear(58, 32)}${ear(40, 26, 1.25)}`],
  ore: ['#d5e3f2', '#93acc9', `<path fill="#6f8299" d="m0 52 22-34 14 18 14-25 30 41v8H0z"/><path fill="#fff" d="m22 18 7 10-5-1-4 4-4-4zM50 11l9 13-6-2-5 5-5-5z"/><g transform="translate(40 45)"><path fill="#4d8fe8" d="m-14 9 3-14 6-5 5 8v11z"/><path fill="#8fc0ff" d="m-11-5 6-5v19z"/><path fill="#3b77cc" d="m0 9 1-18 7-7 6 9-2 16z"/><path fill="#9fcaff" d="m1-9 7-7v25z"/></g>`],
  amber: ['#ffd98a', '#f78a2c', `<path fill="#c4561b" d="M0 44q22-11 42-3t38-5v24H0z"/><circle cx="40" cy="31" r="21" fill="#fff3b0" opacity=".45"/><path fill="#ff9412" d="M40 8c9 12 15 19 15 28a15 15 0 0 1-30 0c0-9 6-16 15-28z"/><path fill="#ffc24a" d="M40 15c6 9 10 14 10 21a10 10 0 0 1-20 0c0-7 4-12 10-21z"/><ellipse cx="35" cy="34" rx="2.800" ry="6" fill="#fff8d6" transform="rotate(14 35 34)"/>`],
};

export function ResArt({ res }: { res: Res }) {
  const [a, b, body] = ART[res], id = `sky${useId().replace(/\W/g, '')}`;
  return (
    <svg className="art" viewBox="0 0 80 60" preserveAspectRatio="xMidYMax slice" aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: `<defs><linearGradient id="${id}" x2="0" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><path fill="url(#${id})" d="M0 0h80v60H0z"/>${body}` }} />
  );
}
