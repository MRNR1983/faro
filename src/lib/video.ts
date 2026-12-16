export const videoAbierto = (): boolean => {
  const v = String(import.meta.env.PUBLIC_VIDEO ?? '').trim();
  return v ? v === '1' : Boolean(import.meta.env.DEV);
};
export const claveVideo = <K extends string>(clave: K): K => (videoAbierto() ? clave : `${clave}.nv` as K);
