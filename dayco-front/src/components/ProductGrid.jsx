import { useState, useEffect, useCallback, useRef } from 'react';
import { Link } from 'react-router-dom';
import useEmblaCarousel from 'embla-carousel-react';
import api from '../api/axios';
import { usePageLoad } from '../context/PageLoadContext';
import './ProductGrid.css';

const TWEEN_FACTOR_BASE = 0.65;

const numberWithinRange = (number, min, max) => Math.min(Math.max(number, min), max);

function ProductGrid() {
  const [productos, setProductos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);
  const { markReady } = usePageLoad();

  const [emblaRef, emblaApi] = useEmblaCarousel(
    { loop: true, align: 'center', containScroll: false }
  );

  const slideRefs = useRef([]);
  const tweenFactor = useRef(0);

  useEffect(() => {
    const fetchProductos = async () => {
      try {
        const respuesta = await api.get('/productos');
        setProductos(respuesta.data);
      } catch {
        setError('No se pudieron cargar los productos.');
      } finally {
        setCargando(false);
        markReady();
      }
    };

    fetchProductos();
  }, []);

  const setTweenFactor = useCallback((api) => {
    tweenFactor.current = TWEEN_FACTOR_BASE * api.scrollSnapList().length;
  }, []);

  const tweenScale = useCallback((api, eventName) => {
    const engine = api.internalEngine();
    const scrollProgress = api.scrollProgress();
    const slidesInView = api.slidesInView();
    const isScrollEvent = eventName === 'scroll';

    api.scrollSnapList().forEach((scrollSnap, snapIndex) => {
      let diffToTarget = scrollSnap - scrollProgress;
      const slidesInSnap = engine.slideRegistry[snapIndex];

      slidesInSnap.forEach((slideIndex) => {
        if (isScrollEvent && !slidesInView.includes(slideIndex)) return;

        if (engine.options.loop) {
          engine.slideLooper.loopPoints.forEach((loopItem) => {
            const target = loopItem.target();
            if (slideIndex === loopItem.index && target !== 0) {
              const sign = Math.sign(target);
              if (sign === -1) diffToTarget = scrollSnap - (1 + scrollProgress);
              if (sign === 1) diffToTarget = scrollSnap + (1 - scrollProgress);
            }
          });
        }

        const tweenValue = 1 - Math.abs(diffToTarget * tweenFactor.current);
        const scale = numberWithinRange(tweenValue, 0.72, 1);
        const opacity = numberWithinRange(tweenValue, 0.45, 1);
        const node = slideRefs.current[slideIndex];
        if (node) {
          node.style.transform = `scale(${scale})`;
          node.style.opacity = opacity;
          if (node.parentElement) {
            node.parentElement.style.zIndex = Math.round(scale * 100);
          }
        }
      });
    });
  }, []);

  useEffect(() => {
    if (!emblaApi) return;
    setTweenFactor(emblaApi);
    tweenScale(emblaApi);

    emblaApi
      .on('reInit', setTweenFactor)
      .on('reInit', tweenScale)
      .on('scroll', tweenScale)
      .on('slideFocus', tweenScale);
  }, [emblaApi, setTweenFactor, tweenScale]);

  const scrollPrev = useCallback(() => emblaApi && emblaApi.scrollPrev(), [emblaApi]);
  const scrollNext = useCallback(() => emblaApi && emblaApi.scrollNext(), [emblaApi]);
  const scrollTo = useCallback((index) => emblaApi && emblaApi.scrollTo(index), [emblaApi]);

  if (cargando) return <div className="grid__estado">Cargando productos...</div>;
  if (error) return <div className="grid__estado grid__estado--error">{error}</div>;
  if (productos.length === 0) return <div className="grid__estado">No hay productos disponibles.</div>;

  return (
    <section id="productos" className="product-grid">
      <div className="product-grid__header">
        <h2>Nuestros Productos</h2>
        <div className="divider" />
      </div>

      <div className="product-carousel">
        <button
          type="button"
          className="product-carousel__arrow product-carousel__arrow--prev"
          onClick={scrollPrev}
          aria-label="Producto anterior"
        >
          ‹
        </button>

        <div className="product-carousel__viewport" ref={emblaRef}>
          <div className="product-carousel__container">
            {productos.map((producto, index) => (
              <div
                className="product-carousel__slide"
                key={producto.id}
                onClick={() => scrollTo(index)}
              >
                <div
                  className="product-carousel__slide-inner"
                  ref={(el) => { slideRefs.current[index] = el; }}
                >
                  <div className="product-card">
                    <div className="product-card__imagen">
                      <img
                        src={producto.imagen_url
                          ? `${import.meta.env.VITE_BASE_URL || 'http://127.0.0.1:3000'}${producto.imagen_url}`
                          : '/fallback.png'}
                        alt={producto.titulo}
                        width="400"
                        height="400"
                      />
                    </div>
                    <div className="product-card__contenido">
                      <h3>{producto.titulo}</h3>
                      <p>{producto.descripcion}</p>
                      <Link to={`/productos/${producto.id}`} className="product-card__btn">
                        Ver más
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <button
          type="button"
          className="product-carousel__arrow product-carousel__arrow--next"
          onClick={scrollNext}
          aria-label="Siguiente producto"
        >
          ›
        </button>
      </div>
    </section>
  );
}
export default ProductGrid;
