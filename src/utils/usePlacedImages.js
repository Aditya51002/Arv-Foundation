import { useState, useEffect } from "react";
import { fetchAllPlacedImages } from "./imageApi.js";

const imageCache = {
  data: null,
  timestamp: 0,
  expiry: 60 * 1000, // 60 seconds cache
  promise: null,
};

export const getPlacedImagesShared = () => {
  const now = Date.now();
  if (imageCache.data && now - imageCache.timestamp < imageCache.expiry) {
    return Promise.resolve(imageCache.data);
  }

  if (!imageCache.promise) {
    const requestPromise = fetchAllPlacedImages()
      .then((data) => {
        const list = Array.isArray(data) ? data : [];
        if (imageCache.promise === requestPromise) {
          imageCache.data = list;
          imageCache.timestamp = Date.now();
        }
        return list;
      })
      .finally(() => {
        if (imageCache.promise === requestPromise) {
          imageCache.promise = null;
        }
      });

    imageCache.promise = requestPromise;
  }

  return imageCache.promise;
};

export const clearImageCache = () => {
  imageCache.data = null;
  imageCache.timestamp = 0;
  imageCache.promise = null;
};

/**
 * Hook to fetch images assigned to a specific page:section.
 * Fetches /api/images/placed once per 60s and filters by prefix client-side.
 *
 * @param {string} page   - e.g. "work", "initiative", "about", "partner"
 * @param {string} section - e.g. "orphanage-support", "volunteers"
 * @param {number} slotCount - number of slots (default 3)
 */
export const usePlacedImages = (page, section, slotCount = 3) => {
  const [images, setImages] = useState(Array(slotCount).fill(null));
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!page || !section) return;

    let cancelled = false;
    const load = async () => {
      try {
        setLoading(true);
        const allPlaced = await getPlacedImagesShared();
        const prefix = `${page}:${section}:`;

        const slots = Array(slotCount).fill(null);
        allPlaced.forEach((img) => {
          if (!img.placement || !img.placement.startsWith(prefix)) return;
          const parts = img.placement.split(":");
          const slotIndex = parseInt(parts[2], 10);
          if (slotIndex >= 0 && slotIndex < slotCount) {
            slots[slotIndex] = img.url;
          }
        });

        if (!cancelled) setImages(slots);
      } catch (err) {
        console.error(`Failed to load images for ${page}:${section}`, err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [page, section, slotCount]);

  return { images, loading };
};
