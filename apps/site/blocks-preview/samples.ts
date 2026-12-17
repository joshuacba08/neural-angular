import type { Album } from '../../../templates/blocks/library';
import type { Notice } from '../../../templates/blocks/inbox';

export const albums: Album[] = [
  {
    name: 'Landscapes',
    photos: [
      { name: 'Northern lights', src: 'images/aurora-iceland.jpg' },
      { name: 'Alpine twilight', src: 'images/alpine-twilight.jpg' },
      { name: 'Yosemite', src: 'images/yosemite-reflection.jpg' },
    ],
  },
  {
    name: 'Digital art',
    photos: [
      { name: 'Glass', src: 'images/neural-abstract-glass.jpg' },
      { name: 'Orbit', src: 'images/orbital-earth-network.jpg' },
    ],
  },
];

export const members = [
  {
    id: 'a',
    name: 'Amara Okafor',
    email: 'amara@example.com',
    role: 'Product',
  },
  { id: 'b', name: 'Kai Ito', email: 'kai@example.com', role: 'Engineering' },
  { id: 'c', name: 'Sofia Rocha', email: 'sofia@example.com', role: 'Design' },
  {
    id: 'd',
    name: 'Evan Park',
    email: 'evan@example.com',
    role: 'Engineering',
  },
];

export const notices: readonly Notice[] = [
  {
    id: '1',
    author: 'Sofia Rocha',
    text: 'Shared the new checkout prototype.',
    read: false,
    archived: false,
  },
  {
    id: '2',
    author: 'Kai Ito',
    text: 'Requested a review on the release branch.',
    read: false,
    archived: false,
  },
  {
    id: '3',
    author: 'Amara Okafor',
    text: 'Updated the launch checklist.',
    read: true,
    archived: false,
  },
  {
    id: '4',
    author: 'Evan Park',
    text: 'Published the weekly report.',
    read: true,
    archived: true,
  },
];

export const sales = Array.from({ length: 60 }, (_, day) => {
  const orders = 35 + day * 2 + Math.round(18 * Math.sin(day * 2));
  return {
    orders,
    revenue: orders * (50 + (day % 5) * 7),
    visitors: 1200 + day * 52 + Math.round(540 * Math.cos(day)),
  };
});
