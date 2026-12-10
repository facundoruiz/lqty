import { getDb } from './firebase-config';
// Firestore functions will be imported dinámicamente where needed to reduce bundle size
import { refreshCircularText } from './index.js';
import { escapeHtml, sanitizeRichHtml } from './js/utils/sanitize.js';
import { registerContentView, openContentView, goBackFromContent } from './js/content-router.js';
import { setPageMeta, setStructuredData, absoluteUrl, contentUrl } from './js/seo.js';
import { buildBreadcrumbs, contentLink } from './js/breadcrumbs.js';

// Caché de fichas abiertas en la vista dedicada (además de window.allBlogs).
const blogViewCache = new Map();

// Productos cargados en el landing, para enlazar una ficha con sus mezclas.
let routingProducts = [];

function findBlogForView(id) {
  return (window.allBlogs || []).find((b) => b.id === id) || blogViewCache.get(id);
}

// Variables para la paginación de blogs
const BLOGS_PER_PAGE = 4; // Número de blogs a mostrar por página

// Cache para almacenar documentos de paginación y reducir consultas repetidas
const paginationCache = {
  firstPage: null,
  pages: new Map(), // Mapa para almacenar resultados de páginas por cursor
  isLastPage: false
};

/**
 * Obtiene blogs con paginación avanzada usando cursores de Firestore
 * @param {Object} options - Opciones de paginación
 * @param {Object} options.lastVisible - Documento cursor para "siguiente página" 
 * @param {Object} options.firstVisible - Documento cursor para "página anterior"
 * @param {Boolean} options.loadPrevious - Si es true, carga la página anterior
 * @param {Number} options.limitCount - Número de blogs a cargar
 * @returns {Object} - Resultado con blogs y cursores para navegación
 */
export async function fetchBlogs(options = {}) {
    const { 
        lastVisible = null, 
        firstVisible = null,
        loadPrevious = false,
        limitCount = BLOGS_PER_PAGE
    } = options;

    let blogsQuery;
    
    // Intentar usar caché si existe para la página solicitada
    const cacheKey = lastVisible?.id || firstVisible?.id || 'first';
    if (paginationCache.pages.has(cacheKey) && !loadPrevious) {
        console.log('Usando caché para clave:', cacheKey);
        return paginationCache.pages.get(cacheKey);
    }

    try {
        const db = await getDb();
        const getDocs = window.firebase.firestore.getDocs;
        const collection = window.firebase.firestore.collection;
        const query = window.firebase.firestore.query;
        const orderBy = window.firebase.firestore.orderBy;
        const limit = window.firebase.firestore.limit;
        const startAfter = window.firebase.firestore.startAfter;
        const startAt = window.firebase.firestore.startAt;
        const endBefore = window.firebase.firestore.endBefore;
        const limitToLast = window.firebase.firestore.limitToLast;
        if (loadPrevious && firstVisible) {
            // Carga página anterior usando limitToLast y endBefore
            blogsQuery = query(
                collection(db, 'blogs'), 
                orderBy('created_at'), 
                endBefore(firstVisible), 
                limitToLast(limitCount)
            );
        } else if (lastVisible) {
            // Carga siguiente página
            blogsQuery = query(
                collection(db, 'blogs'), 
                orderBy('created_at'), 
                startAfter(lastVisible), 
                limit(limitCount)
            );
        } else {
            // Carga primera página
            blogsQuery = query(
                collection(db, 'blogs'), 
                orderBy('created_at'), 
                limit(limitCount)
            );
        }

        const blogsSnapshot = await getDocs(blogsQuery);
        
        if (blogsSnapshot.empty) {
            return {
                blogs: [],
                firstVisible: null,
                lastVisible: null,
                isFirstPage: true,
                isLastPage: true
            };
        }

        const blogs = blogsSnapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        }));

        // Determinar si es primera o última página
        const isFirstPage = !lastVisible && !loadPrevious;
        const isLastPage = blogsSnapshot.docs.length < limitCount;

        // Guardar primera página para navegación
        if (isFirstPage) {
            paginationCache.firstPage = {
                firstVisible: null,
                lastVisible: blogsSnapshot.docs[blogsSnapshot.docs.length - 1],
                isFirstPage: true,
                isLastPage: isLastPage
            };
        }

        // Almacenar en caché esta página
        const result = {
            blogs,
            firstVisible: blogsSnapshot.docs[0] || null,
            lastVisible: blogsSnapshot.docs[blogsSnapshot.docs.length - 1] || null,
            isFirstPage: isFirstPage,
            isLastPage: isLastPage
        };
        
        paginationCache.pages.set(result.firstVisible?.id || 'first', result);
        if (isLastPage) {
            paginationCache.isLastPage = true;
        }

        return result;

    } catch (error) {
        console.error("Error fetching blogs:", error);
        throw error;
    }
}

// Función para obtener un blog específico por su ID
export async function fetchBlogById(blogId) {
    try {
    const db = await getDb();
    const doc = window.firebase.firestore.doc;
    const getDoc = window.firebase.firestore.getDoc;
    const blogRef = doc(db, 'blogs', blogId);
    const blogDoc = await getDoc(blogRef);
        
        if (blogDoc.exists()) {
            return {
                id: blogDoc.id,
                ...blogDoc.data()
            };
        } else {
            console.error(`Blog con ID ${blogId} no encontrado en la base de datos`);
            return null;
        }
    } catch (error) {
        console.error('Error al obtener el blog:', error);
        throw error;
    }
}

// Estados para el manejo de paginación
let paginationState = {
    isLoading: false,
    currentLastVisible: null,
    currentFirstVisible: null,
    isFirstPage: true,
    isLastPage: false
};

// Optimizar la paginación con navegación bidireccional e indicadores de carga
export async function renderBlogs(options = {}) {
    const { 
        loadPrevious = false,
        reset = false
    } = options;
    
    const container = document.getElementById('blogs-container');
    const loadMoreBtn = document.getElementById('load-more-blogs');
    const endOfBlogsMsg = document.getElementById('end-of-blogs');
    
    // Si estamos cargando, evita llamadas duplicadas
    if (paginationState.isLoading) {
        console.log("Carga en progreso, evitando petición duplicada");
        return;
    }
    
    paginationState.isLoading = true;

    // Si reset es true, reiniciamos la paginación
    if (reset) {
        container.innerHTML = '<div class="loading-indicator" role="status" aria-live="polite">'
            + '<div class="spinner" aria-hidden="true"></div>'
            + '<div class="loading-text">Buscando más fichas...</div>'
            + '</div>';
        paginationState = {
            isLoading: true,
            currentLastVisible: null,
            currentFirstVisible: null,
            isFirstPage: true,
            isLastPage: false
        };
        
        // Actualizar el texto circular para el nuevo elemento de carga
        refreshCircularText();
    }

    // Mostrar indicador de carga solo si no existe ya uno
    const existingLoading = container.querySelector('.loading-indicator, .loading');
    if (!existingLoading) {
        const loadingIndicator = document.createElement('div');
    loadingIndicator.className = 'loading-indicator';
    loadingIndicator.setAttribute('role', 'status');
    loadingIndicator.setAttribute('aria-live', 'polite');
    loadingIndicator.innerHTML = '<div class="spinner" aria-hidden="true"></div><div class="loading-text">Cargando...</div>';
        container.appendChild(loadingIndicator);
    }

    try {
        // Determinar qué parámetros pasar según la navegación solicitada
        const fetchOptions = loadPrevious 
            ? { firstVisible: paginationState.currentFirstVisible, loadPrevious: true }
            : { lastVisible: paginationState.currentLastVisible };

        // Obtener blogs paginados
        const { 
            blogs, 
            firstVisible, 
            lastVisible, 
            isFirstPage, 
            isLastPage 
        } = await fetchBlogs(fetchOptions);

        // Actualizar estado de paginación
        paginationState = {
            ...paginationState,
            isLoading: false,
            currentFirstVisible: firstVisible,
            currentLastVisible: lastVisible,
            isFirstPage,
            isLastPage
        };

        // Eliminar TODOS los indicadores de carga
        const loadingElements = container.querySelectorAll('.loading-indicator, .loading');
        loadingElements.forEach(el => {
            if (container.contains(el)) {
                container.removeChild(el);
            }
        });

        if (!blogs.length) {
            if (reset) {
                container.innerHTML = '<div class="no-results">No se encontraron blogs</div>';
                loadMoreBtn.style.display = 'none';
                endOfBlogsMsg.style.display = 'none';
            }
            return;
        }

        // Limpiar contenedor si estamos reseteando o navegando hacia atrás
        if (reset || loadPrevious) {
            container.innerHTML = '';
        }

        // Renderizar blogs
        const newBlogsHTML = blogs.map(blog => `
            <div class="blog-card paper" data-id="${escapeHtml(blog.id)}">
                        <div class="blog-image">
                            <img src="${escapeHtml(blog.image_path || './asset/img/logo_gris.jpeg')}" alt="${escapeHtml(blog.title)}" loading="lazy" decoding="async" width="324" height="182" />
                        </div>
                <div class="blog-info">
                    <h3 class="blog-post-title">${escapeHtml(blog.title)}</h3>
                    <p class="blog-excerpt">${escapeHtml(blog.excerpt)}</p>
                    <a href="#" class="read-more" data-id="${escapeHtml(blog.id)}">Leer más</a>
                </div>
            </div>
        `).join('');

        // Insertar al principio si es navegación hacia atrás, al final si es hacia adelante
        if (loadPrevious) {
            container.insertAdjacentHTML('afterbegin', newBlogsHTML);
            // Desplazar hacia arriba para mostrar los nuevos elementos
            container.firstElementChild.scrollIntoView({ behavior: 'smooth', block: 'start' });
        } else {
            container.insertAdjacentHTML('beforeend', newBlogsHTML);
        }

        // Agregar listeners a los nuevos enlaces "Leer más"
        addReadMoreListeners(container, blogs);

        // Actualizar visibilidad del botón y mensaje
        updatePaginationControls(loadMoreBtn, endOfBlogsMsg);
        
    } catch (error) {
        console.error('Error al cargar los blogs:', error);
        
        // Eliminar TODOS los indicadores de carga incluso en caso de error
        const loadingElements = container.querySelectorAll('.loading-indicator, .loading');
        loadingElements.forEach(el => {
            if (container.contains(el)) {
                container.removeChild(el);
            }
        });
        
        if (reset) {
            container.innerHTML = '<div class="error-message">Error al cargar los blogs. Inténtalo de nuevo más tarde.</div>';
        } else {
            const errorMsg = document.createElement('div');
            errorMsg.className = 'error-message';
            errorMsg.textContent = 'Error al cargar más blogs. Inténtalo de nuevo.';
            container.appendChild(errorMsg);
            
            // Auto-eliminar mensaje de error después de 3 segundos
            setTimeout(() => {
                if (container.contains(errorMsg)) {
                    container.removeChild(errorMsg);
                }
            }, 3000);
        }
        
        // Restaurar estado de carga
        paginationState.isLoading = false;
    }
}

// Actualizar controles de paginación
function updatePaginationControls(loadMoreBtn, endOfBlogsMsg) {
    if (!loadMoreBtn || !endOfBlogsMsg) return;

    // Obtener el botón de página anterior
    const prevPageBtn = document.getElementById('prev-page-blogs');
    
    // Manejar visibilidad del botón "Página Anterior"
    if (prevPageBtn) {
        if (paginationState.isFirstPage) {
            prevPageBtn.style.display = 'none';
        } else {
            prevPageBtn.style.display = 'inline-block';
            
            // Remover listeners anteriores para evitar duplicados
            const newPrevBtn = prevPageBtn.cloneNode(true);
            prevPageBtn.parentNode.replaceChild(newPrevBtn, prevPageBtn);
            
            // Agregar nuevo listener para navegar a la página anterior
            newPrevBtn.onclick = () => renderBlogs({ loadPrevious: true });
        }
    }
    
    // Manejar visibilidad del botón "Cargar Más"
    if (paginationState.isLastPage) {
        loadMoreBtn.style.display = 'none';
        endOfBlogsMsg.style.display = 'block';
    } else {
        loadMoreBtn.style.display = 'inline-block';
        endOfBlogsMsg.style.display = 'none';
        
        // Remover listeners anteriores para evitar duplicados
        const newBtn = loadMoreBtn.cloneNode(true);
        loadMoreBtn.parentNode.replaceChild(newBtn, loadMoreBtn);
        
        // Agregar nuevo listener para cargar más blogs
        newBtn.onclick = () => renderBlogs({ loadPrevious: false });
    }
}

// Función auxiliar para agregar event listeners a los enlaces "Leer más".
// Abre la ficha en la vista dedicada (?ficha=), no en un modal.
function addReadMoreListeners(container, blogs) {
    container.querySelectorAll('.read-more, .blog-card').forEach(link => {
        // Remover listener existente si lo hubiera (usando cloneNode)
        const newLink = link.cloneNode(true);
        link.parentNode.replaceChild(newLink, link);

        newLink.addEventListener('click', async (e) => {
            e.preventDefault();
            const blogId = newLink.dataset.id;

            // Buscar en las fichas ya cargadas; si falta el contenido, traerlo.
            let blog = findBlogForView(blogId) || blogs.find(b => b.id === blogId);
            if (!blog || !blog.content) {
                try {
                    blog = await fetchBlogById(blogId);
                } catch (error) {
                    console.error('No se pudo cargar la ficha:', error);
                }
            }

            if (blog) {
                blogViewCache.set(blogId, blog);
                openContentView('ficha', blogId);
            }
        });
    });
}

// Mezclas que incluyen esta ficha (según related_blogs/receta del producto).
function findMixesForBlog(blogId) {
  return routingProducts.filter((product) => {
    const refs = product.related_blogs || product.receta || [];
    return refs.some((ref) => (ref && typeof ref === 'object' ? ref.id : ref) === blogId);
  });
}

function buildRelatedMixesHtml(blog) {
  const mixes = findMixesForBlog(blog.id);
  if (!mixes.length) return '';
  const items = mixes
    .map((product) => `<li>${contentLink('mezcla', product.id, product.title)}</li>`)
    .join('');
  return `
    <section class="blog-related-mixes">
      <h2>Mezclas que incluyen esta hierba</h2>
      <ul class="related-mix-list">${items}</ul>
    </section>`;
}

// Vista dedicada de ficha/blog (lectura, no modal).
function renderBlogFullView(blog) {
  const view = document.getElementById('blog-full-view');
  if (!view) return;

  const mainDisclaimer = document.querySelector('.disclaimer-content span');
  const disclaimerText = mainDisclaimer ? mainDisclaimer.innerHTML :
    '<p>Información solo con fines informativos. Consulta con un profesional de la salud antes de cualquier uso.</p>';

  const breadcrumbs = buildBreadcrumbs([
    { label: 'Inicio', href: '#inicio' },
    { label: 'Fichas', href: '#fichas' },
    { label: blog.title }
  ]);

  view.innerHTML = `
    <div class="blog-full-inner">
      <button type="button" class="btn-back" data-action="back">
        <i class="bi bi-arrow-left"></i> Volver a las fichas
      </button>
      ${breadcrumbs}
      <article class="blog-full-article">
        <header class="blog-full-header">
          <h1 id="blog-full-title">${escapeHtml(blog.title)}</h1>
          <button class="disclaimer-btn" title="Declinación de responsabilidad">
            <i class="bi bi-exclamation-triangle"></i>
          </button>
        </header>
        <div class="modal-disclaimer-container" style="display: none;">
          <p>${disclaimerText}</p>
        </div>
        <div class="blog-full-photo">
          <img src="${escapeHtml(blog.image_path || './asset/img/logo_gris.jpeg')}" alt="${escapeHtml(blog.title)}" decoding="async" fetchpriority="high" width="760" height="428" />
        </div>
        <p class="blog-full-excerpt">${escapeHtml(blog.excerpt || '')}</p>
        <div class="blog-content">
          ${sanitizeRichHtml(blog.content) || 'Contenido no disponible'}
        </div>
        ${buildRelatedMixesHtml(blog)}
      </article>
    </div>`;

  const back = view.querySelector('[data-action="back"]');
  if (back) {
    back.addEventListener('click', () => goBackFromContent('fichas'));
    back.focus({ preventScroll: true });
  }

  const disclaimerBtn = view.querySelector('.disclaimer-btn');
  const disclaimerContainer = view.querySelector('.modal-disclaimer-container');
  if (disclaimerBtn && disclaimerContainer) {
    disclaimerBtn.addEventListener('click', () => {
      disclaimerContainer.style.display =
        disclaimerContainer.style.display === 'none' ? 'block' : 'none';
    });
  }

  // Enlaces internos ficha -> mezcla (y futuros enlaces entre vistas).
  view.querySelectorAll('[data-open-view]').forEach((link) => {
    link.addEventListener('click', (event) => {
      event.preventDefault();
      openContentView(link.dataset.openView, link.dataset.viewId);
    });
  });
}

// Registra la vista dedicada de ficha en el router compartido (?ficha=).
export function initBlogRouting(products) {
  if (Array.isArray(products)) routingProducts = products;
  registerContentView('ficha', {
    viewId: 'blog-full-view',
    render: (id) => {
      const blog = findBlogForView(id);
      if (!blog) return false;
      renderBlogFullView(blog);
      const description = String(blog.excerpt || '').slice(0, 160);
      const image = absoluteUrl(blog.image_path || './asset/img/logo_gris.jpeg');
      const url = contentUrl('ficha', blog.id);
      setPageMeta({
        title: `${blog.title} | La que tomo Yo!`,
        description,
        image,
        url
      });
      setStructuredData({
        '@context': 'https://schema.org',
        '@type': 'Article',
        headline: blog.title,
        description,
        image,
        url,
        inLanguage: 'es-AR',
        author: { '@type': 'Organization', name: 'La que tomo Yo!' },
        publisher: {
          '@type': 'Organization',
          name: 'La que tomo Yo!',
          logo: { '@type': 'ImageObject', url: absoluteUrl('./asset/img/logo.png') }
        },
        datePublished: typeof blog.created_at === 'string' ? blog.created_at : undefined
      });
      return true;
    }
  });
}
