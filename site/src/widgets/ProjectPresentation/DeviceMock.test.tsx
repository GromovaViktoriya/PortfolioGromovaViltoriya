import { fireEvent, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DeviceMock } from './DeviceMock';

const phone = { kind: 'phone' as const, shots: ['/assets/ui/projects/shot-ritm2.webp'], videos: ['/assets/videos/ritm/ritm-home'], l: 0, t: 0, w: 272 };

describe('DeviceMock', () => {
  afterEach(() => vi.restoreAllMocks());

  it('shows the device only once its frame is in, and only then loads the recording', () => {
    const { container } = render(<DeviceMock device={phone} />);
    const dev = container.firstElementChild as HTMLElement;
    expect(dev).not.toHaveAttribute('data-ready');
    expect(container.querySelector('video')).toBeNull();
    fireEvent.load(dev.querySelector(':scope > img')!);
    expect(dev).toHaveAttribute('data-ready');
    expect(container.querySelector('video')).not.toBeNull();
  });

  it('plays the screen recording in the mock (WebM, then MP4), muted and looping, with its poster', () => {
    const { container } = render(<DeviceMock device={phone} />);
    fireEvent.load(container.querySelector('div > img')!);
    const video = container.querySelector('video')!;
    expect(video).toHaveAttribute('poster', '/assets/videos/ritm/ritm-home-poster.webp');
    expect(video.muted).toBe(true);
    expect(video).toHaveAttribute('loop');
    expect(video).toHaveAttribute('playsinline');
    expect([...video.querySelectorAll('source')].map((s) => s.getAttribute('src'))).toEqual(['/assets/videos/ritm/ritm-home.webm', '/assets/videos/ritm/ritm-home.mp4']);
  });

  it('keeps the screenshot when a device has no recording', () => {
    const { container } = render(<DeviceMock device={{ ...phone, videos: undefined }} />);
    expect(container.querySelector('video')).toBeNull();
  });

  it('shows only the poster with reduced motion', () => {
    vi.spyOn(window, 'matchMedia').mockImplementation((q: string) => ({ matches: q.includes('reduce'), media: q, addEventListener() {}, removeEventListener() {} }) as unknown as MediaQueryList);
    const { container } = render(<DeviceMock device={phone} />);
    expect(container.querySelector('video')).toBeNull();
    expect(container.querySelector('[style*="ritm-home-poster"]')).not.toBeNull();
  });
});
