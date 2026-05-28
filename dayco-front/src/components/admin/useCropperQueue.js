import { useState, useRef, useCallback } from 'react';

const leerArchivoComoDataURL = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });

const ESTADO_INICIAL = { cola: [], indice: 0, abierto: false };

/**
 * Orquesta el recorte secuencial de uno o varios archivos con un mismo modal.
 * Una cola de longitud 1 cubre el caso de imagen única; N archivos abren el
 * cropper uno tras otro. El callback recibe cada blob recortado y su índice.
 */
export function useCropperQueue() {
  const [estado, setEstado] = useState(ESTADO_INICIAL);
  const callbackRef = useRef(null);

  const encolar = useCallback(async (archivos, onCadaRecorte) => {
    const lista = Array.from(archivos);
    if (lista.length === 0) return;

    callbackRef.current = onCadaRecorte;
    const fuentes = await Promise.all(lista.map(leerArchivoComoDataURL));
    setEstado({ cola: fuentes, indice: 0, abierto: true });
  }, []);

  const cerrar = useCallback(() => {
    callbackRef.current = null;
    setEstado(ESTADO_INICIAL);
  }, []);

  const aplicarRecorte = useCallback(
    (blob) => {
      setEstado((prev) => {
        callbackRef.current?.(blob, prev.indice);
        const siguiente = prev.indice + 1;
        if (siguiente >= prev.cola.length) {
          callbackRef.current = null;
          return ESTADO_INICIAL;
        }
        return { ...prev, indice: siguiente };
      });
    },
    []
  );

  return {
    abierto: estado.abierto,
    imagenActual: estado.cola[estado.indice] ?? null,
    encolar,
    aplicarRecorte,
    cancelar: cerrar,
  };
}

export default useCropperQueue;
