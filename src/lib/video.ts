export const videoAbierto = (): boolean => Boolean(import.meta.env.DEV) || String(import.meta.env.PUBLIC_VIDEO ?? '') === '1';
export const claveVideo = <K extends string>(clave: K): K => (videoAbierto() ? clave : `${clave}.nv` as K);
