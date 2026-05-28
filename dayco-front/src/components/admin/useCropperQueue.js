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
 * El callback se llama FUERA del state updater para evitar la doble invocación
 * de React StrictMode, que causaría subidas duplicadas al servidor.
 */
export function useCropperQueue() {
  const [estado, setEstado] = useState(ESTADO_INICIAL);
  const callbackRef = useRef(null);
  const indiceRef = useRef(0);

  const encolar = useCallback(async (archivos, onCadaRecorte) => {
    const lista = Array.from(archivos);
    if (lista.length === 0) return;
    callbackRef.current = onCadaRecorte;
    indiceRef.current = 0;
    const fuentes = await Promise.all(lista.map(leerArchivoComoDataURL));
    setEstado({ cola: fuentes, indice: 0, abierto: true });
  }, []);

  const cerrar = useCallback(() => {
    callbackRef.current = null;
    indiceRef.current = 0;
    setEstado(ESTADO_INICIAL);
  }, []);

  const aplicarRecorte = useCallback((blob) => {
    // Llamar el callback ANTES de setEstado para evitar doble ejecución en StrictMode
    callbackRef.current?.(blob, indiceRef.current);

    setEstado((prev) => {
      const siguiente = prev.indice + 1;
      if (siguiente >= prev.cola.length) {
        indiceRef.current = 0;
        return ESTADO_INICIAL;
      }
      indiceRef.current = siguiente;
      return { ...prev, indice: siguiente };
    });
  }, []);

  return {
    abierto: estado.abierto,
    imagenActual: estado.cola[estado.indice] ?? null,
    encolar,
    aplicarRecorte,
    cancelar: cerrar,
  };
}

export default useCropperQueue;
