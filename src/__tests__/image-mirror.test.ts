import { beforeEach, describe, expect, it, vi } from 'vitest';

const uploadMock = vi.fn();
const deleteMock = vi.fn();
let configured = true;

vi.mock('@/lib/cloudinary', () => ({
  get isCloudinaryConfigured() {
    return configured;
  },
  uploadProductImage: (...args: unknown[]) => uploadMock(...args),
  deleteProductImage: (...args: unknown[]) => deleteMock(...args),
}));

import {
  mirrorImagesToCloudinary,
  rollbackMirroredImages,
} from '@/modules/importer/image-mirror.service';
import {
  isHotlinkProtectedImage,
  normalizeDisplayImageUrl,
  validateProxyImageUrl,
} from '@/lib/image-url';

const opts = { tenantId: 'abd-ecom-main', productSlug: 'montre-s9' };

describe('Import Alibaba → Cloudinary', () => {
  beforeEach(() => {
    uploadMock.mockReset();
    deleteMock.mockReset();
    configured = true;
  });

  it("conserve les URLs d'origine si Cloudinary n'est pas configuré", async () => {
    configured = false;
    const res = await mirrorImagesToCloudinary(
      ['https://sc04.alicdn.com/kf/H1.jpg'],
      opts,
    );
    expect(res.cloudinaryEnabled).toBe(false);
    expect(res.images[0].url).toBe('https://sc04.alicdn.com/kf/H1.jpg');
    expect(uploadMock).not.toHaveBeenCalled();
  });

  it("téléverse dans le dossier du produit, garde l'ordre et replie sur l'URL d'origine en cas d'échec", async () => {
    uploadMock.mockImplementation(async (url: string, folder: string) => {
      expect(folder).toBe('abd-ecom/abd-ecom-main/products/montre-s9');
      if (url.includes('H2')) throw new Error('fetch failed');
      return {
        url: `https://res.cloudinary.com/demo/${url.split('/').pop()}`,
        publicId: `pid-${url.split('/').pop()}`,
      };
    });

    const res = await mirrorImagesToCloudinary(
      [
        'https://sc04.alicdn.com/kf/H1.jpg',
        'https://sc04.alicdn.com/kf/H2.jpg',
        'https://sc04.alicdn.com/kf/H1.jpg', // doublon
        'https://res.cloudinary.com/demo/deja.jpg', // déjà sur Cloudinary
      ],
      opts,
    );

    expect(res.images).toHaveLength(3);
    expect(res.images[0].url).toBe('https://res.cloudinary.com/demo/H1.jpg');
    expect(res.images[0].cloudinaryPublicId).toBe('pid-H1.jpg');
    expect(res.images[1].url).toBe('https://sc04.alicdn.com/kf/H2.jpg');
    expect(res.images[1].mirrored).toBe(false);
    expect(res.images[2].url).toBe('https://res.cloudinary.com/demo/deja.jpg');
    expect(res.mirroredCount).toBe(1);
    expect(res.failedCount).toBe(1);
  });

  it('supprime les images téléversées lors du rollback', async () => {
    deleteMock.mockResolvedValue(true);
    await rollbackMirroredImages([
      { url: 'a', originalUrl: 'a', cloudinaryPublicId: 'pid-a', mirrored: true },
      { url: 'b', originalUrl: 'b', cloudinaryPublicId: null, mirrored: false },
    ]);
    expect(deleteMock).toHaveBeenCalledTimes(1);
    expect(deleteMock).toHaveBeenCalledWith('pid-a');
  });

  it('normalise les URLs Alibaba (protocole, miniatures HD) et protège le proxy contre SSRF', () => {
    expect(
      normalizeDisplayImageUrl('//sc04.alicdn.com/kf/H999.jpg_220x220xz.jpg'),
    ).toBe('https://sc04.alicdn.com/kf/H999.jpg');

    expect(
      isHotlinkProtectedImage('https://sc04.alicdn.com/kf/H999.jpg'),
    ).toBe(true);
    expect(
      isHotlinkProtectedImage('https://res.cloudinary.com/demo/img.jpg'),
    ).toBe(false);

    expect(
      validateProxyImageUrl('https://sc04.alicdn.com/kf/H999.jpg').valid,
    ).toBe(true);
    expect(validateProxyImageUrl('https://127.0.0.1/secret.png').valid).toBe(
      false,
    );
    expect(validateProxyImageUrl('https://evil.example.com/a.jpg').valid).toBe(
      false,
    );
  });
});
