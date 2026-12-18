import * as T from "three";
// Bound the cache to five sky maps even at 10x simulation speed.
export function environment(scene: T.Scene) {
  let current = "",
    pending = "";
  const skies = new Map<string, T.DataTexture>();
  const failed = new Set<string>();
  return (
    hour: number,
    light: number,
    warm: number,
    enabled: boolean,
    rain: boolean,
  ) => {
    const id =
      hour < 5 || hour >= 19
        ? "dikhololo_night"
        : rain
          ? "overcast_soil_puresky"
          : hour >= 16
            ? "venice_sunset"
            : hour >= 8
              ? "kloofendal_48d_partly_cloudy_puresky"
              : "kiara_1_dawn";
    scene.environmentIntensity = enabled
      ? (0.17 + 0.55 * light) * (1 - 0.65 * warm)
      : 0;
    if (!enabled || pending || current === id || failed.has(id)) return;
    const cached = skies.get(id);
    if (cached) {
      scene.environment = cached;
      current = id;
      return;
    }
    pending = id;
    void import("three/examples/jsm/loaders/HDRLoader.js")
      .then(({ HDRLoader }) =>
        new HDRLoader().loadAsync(import.meta.env.BASE_URL + id + ".hdr"),
      )
      .then((texture) => {
        texture.mapping = T.EquirectangularReflectionMapping;
        scene.environment = texture;
        skies.set(id, texture);
        current = id;
      })
      .catch(() => failed.add(id))
      .finally(() => {
        pending = "";
      });
  };
}
