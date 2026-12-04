import { getDb } from "./firebase-config";
import { addToCart } from "./js/cart.js";
import { escapeHtml, sanitizeRichHtml } from "./js/utils/sanitize.js";

function isMezcla(product) {
  const cat = (product.category_name || product.category || '').toLowerCase();
  const tags = (product.tags || []).map(t => String(t).toLowerCase());
  return cat.includes('mezcla') || tags.some(t => t.includes('mezcla'));
}

function openGramosModal(product, onChoose) {
  const modal = document.getElementById('gramos-modal');
  const titleEl = document.getElementById('gramos-product-title');
  if (!modal || !titleEl) return;
  if (titleEl) titleEl.textContent = product.title || product.name || 'este producto';
  modal.style.display = 'flex';
  modal.classList.add('visible');
  const close = () => {
    modal.style.display = 'none';
    modal.classList.remove('visible');
    modal.querySelectorAll('.gramos-btn').forEach(btn => btn.removeEventListener('click', handler));
    modal.removeEventListener('click', backdrop);
  };
  function handler(e) {
    const btn = e.target.closest('.gramos-btn');
    if (!btn) return;
    const gramos = parseInt(btn.dataset.gramos, 10);
    onChoose(gramos);
    close();
  }
  function backdrop(e) {
    if (e.target === modal) close();
  }
  modal.querySelectorAll('.gramos-btn').forEach(btn => btn.addEventListener('click', handler));
  modal.addEventListener('click', backdrop);
}

// Helper functions to get Firebase functions from CDN
const getFirebaseFirestore = () => window.firebase.firestore;

function stripHtml(html) {
  if (!html) return '';
  // DOMParser parsea fuera del documento vivo: un <img onerror> del texto
  // nunca llega a insertarse ni a ejecutarse, cosa que sí ocurría con
  // div.innerHTML.
  const doc = new DOMParser().parseFromString(String(html), 'text/html');
  return (doc.body.textContent || '').trim();
}

function sanitizeLandingSectionId(raw) {
  const s = String(raw || 'otros')
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'categoria';
  return `categoria-${s}`;
}

function buildCarouselDescription(product) {
  const text = stripHtml(product.short_description || product.description || product.bajada || '');
  const short = text.slice(0, 320);
  return short || 'Descubre las propiedades de esta mezcla...';
}

function attachProductCardListeners(container, products, blogs) {
  container.querySelectorAll('.product-card').forEach((card) => {
    const productId = card.dataset.id;
    const product = products.find((p) => p.id === productId);
    const pedirBtn = card.querySelector('.product-pedir-btn');
    if (pedirBtn) {
      pedirBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (!product) return;
        if (isMezcla(product)) {
          openGramosModal(product, (gramos) => addToCart(product, 1, gramos));
        } else {
          addToCart(product);
        }
      });
    }
    card.addEventListener('click', (e) => {
      if (e.target.closest('.product-pedir-btn')) return;
      if (product) showProductDetail(product, blogs);
      else if (productId) console.error('Producto no encontrado con ID:', productId);
    });
  });
}

function buildGridSectionHtml(category, products, sectionId, titleId) {
  const title = category.category_name || category.category_id || 'Productos';
  const cards = products
    .map((product) => {
      const categoryLabel = product.category || product.category_name || 'Sin categoría';
      return `
            <div class="product-card" data-id="${escapeHtml(product.id)}" data-category="${escapeHtml(categoryLabel)}">
              <div class="product-image">
                <img src="${escapeHtml(product.image_path || 'asset/img/logo_gris.jpeg')}" alt="${escapeHtml(product.title)}" />
                <div class="product-tag">${escapeHtml(categoryLabel)}</div>
                <button type="button" class="product-pedir-btn" data-id="${escapeHtml(product.id)}" aria-label="Agregar al canasto" title="Pedir">
                  <i class="bi bi-basket"></i> Pedir
                </button>
              </div>
              <div class="product-info">
                <h3>${escapeHtml(product.title)}</h3>
                <div class="product-tags">
                  ${product.tags?.map((tag) => `<span class="tag">${escapeHtml(tag)}</span>`).join('') || ''}
                </div>
              </div>
            </div>
          `;
    })
    .join('');
  return `
    <section class="section products landing-category-grid" id="${sectionId}" aria-labelledby="${titleId}">
      <div class="container">
        <h2 class="section-title" id="${titleId}">${escapeHtml(title)}</h2>
        <div class="underline"></div>
        <div class="product-items">
          ${cards}
        </div>
      </div>
    </section>
  `;
}

function buildCarouselSectionHtml(category, products, sectionId, titleId) {
  const title = category.category_name || category.category_id || 'Productos';
  const items = products
    .map((product) => {
      const categoryLabel = product.category || product.category_name || 'Sin categoría';
      const description = buildCarouselDescription(product);
      return `
        <div class="carousel-item" data-id="${escapeHtml(product.id)}">
          <div class="carousel-item-image">
            <img src="${escapeHtml(product.image_path || 'asset/img/logo_gris.jpeg')}" alt="${escapeHtml(product.title)}" />
            <div class="carousel-item-tag">${escapeHtml(categoryLabel)}</div>
          </div>
          <div class="carousel-item-info">
            <h3>${escapeHtml(product.title)}</h3>
            <div class="carousel-item-description">${escapeHtml(description)}</div>
            <div class="carousel-item-tags">
              ${product.tags?.map((tag) => `<span class="tag">${escapeHtml(tag)}</span>`).join('') || ''}
            </div>
          </div>
        </div>
      `;
    })
    .join('');
  return `
    <section class="section products-carousel landing-category-carousel" id="${sectionId}" aria-labelledby="${titleId}">
      <div class="container">
        <h2 class="section-title" id="${titleId}">${escapeHtml(title)}</h2>
        <div class="underline"></div>
        <div class="carousel-wrapper">
          <div class="carousel-nav">
            <button type="button" class="carousel-btn carousel-prev" aria-label="Anterior">
              <i class="bi bi-chevron-left"></i>
            </button>
            <button type="button" class="carousel-btn carousel-next" aria-label="Siguiente">
              <i class="bi bi-chevron-right"></i>
            </button>
          </div>
          <div class="carousel-container">
            <div class="carousel-track">
              ${items}
            </div>
          </div>
          <div class="carousel-indicators"></div>
        </div>
      </div>
    </section>
  `;
}

/** Renderiza bloques de categoría (grilla o carrusel) según `landing_layout` en Firestore. */
export function renderLandingCategorySections(products, categories, blogs) {
  const root = document.getElementById('productos');
  if (!root) {
    console.error('landing: #productos no encontrado');
    return;
  }

  if (!products || !products.length) {
    root.innerHTML = '<div class="container"><div class="no-results">No se encontraron productos</div></div>';
    return;
  }

  const sortedCats = [...(categories || [])].sort((a, b) =>
    (a.category_name || '').localeCompare(b.category_name || '', 'es')
  );

  const assignedProductIds = new Set();
  const sectionsHtml = [];
  let useMezclasAnchor = true;

  const nextSectionIds = (categoryKey) => {
    const sectionId = useMezclasAnchor ? ((useMezclasAnchor = false), 'mezclas') : sanitizeLandingSectionId(categoryKey);
    const titleId = `title-${sectionId}`;
    return { sectionId, titleId };
  };

  sortedCats.forEach((cat) => {
    const cid = String(cat.category_id);
    const catProducts = products.filter((p) => String(p.category_id) === cid);
    if (!catProducts.length) return;
    catProducts.forEach((p) => assignedProductIds.add(p.id));

    const layout = cat.landing_layout === 'grid' ? 'grid' : 'carousel';
    const { sectionId, titleId } = nextSectionIds(cat.category_id);

    if (layout === 'grid') {
      sectionsHtml.push(buildGridSectionHtml(cat, catProducts, sectionId, titleId));
    } else {
      sectionsHtml.push(buildCarouselSectionHtml(cat, catProducts, sectionId, titleId));
    }
  });

  const orphans = products.filter((p) => !assignedProductIds.has(p.id));
  if (orphans.length) {
    const { sectionId, titleId } = nextSectionIds('otros');
    const pseudo = { category_name: 'Otros', category_id: 'otros', landing_layout: 'carousel' };
    sectionsHtml.push(buildCarouselSectionHtml(pseudo, orphans, sectionId, titleId));
  }

  if (!sectionsHtml.length) {
    root.innerHTML =
      '<div class="container"><div class="no-results">No hay productos publicados en categorías.</div></div>';
    return;
  }

  root.innerHTML = sectionsHtml.join('');

  root.querySelectorAll('.landing-category-grid').forEach((section) => {
    const ids = [...section.querySelectorAll('.product-card')].map((c) => c.dataset.id);
    const sectionProducts = products.filter((p) => ids.includes(p.id));
    attachProductCardListeners(section, sectionProducts, blogs);
  });

  root.querySelectorAll('.landing-category-carousel').forEach((section) => {
    const track = section.querySelector('.carousel-track');
    const indicatorsContainer = section.querySelector('.carousel-indicators');
    const carouselItems = track ? track.querySelectorAll('.carousel-item') : [];
    const n = carouselItems.length;
    if (indicatorsContainer && n) {
      indicatorsContainer.innerHTML = Array.from({ length: n })
        .map(
          (_, i) =>
            `<button type="button" class="carousel-indicator ${i === 0 ? 'active' : ''}" data-slide="${i}" aria-label="Ir al producto ${i + 1}"></button>`
        )
        .join('');
    }
    carouselItems.forEach((item) => {
      item.addEventListener('click', () => {
        const productId = item.dataset.id;
        const product = products.find((p) => p.id === productId);
        if (product) showProductDetail(product, blogs);
      });
    });
    if (n) initializeCarousel(section, n);
  });
}

export function showProductDetail(product, blogs) {
      const modal = document.getElementById('generic-modal');
      const modalBody = document.getElementById('modal-body');
      const closeModalX = document.getElementById('close-modal');
      const closeModalBtn = document.getElementById('close-modal-btn');

      if (!modal || !modalBody || !closeModalX || !closeModalBtn) {
        console.error('Elementos del modal no encontrados en el DOM.');
        return;
      }

      const mainDisclaimer = document.querySelector('.disclaimer-content-hierbas span');
      const disclaimerText = mainDisclaimer ? mainDisclaimer.innerHTML : 
          'La información proporcionada en este sitio web es solo para fines informativos y educativos. No pretende diagnosticar, tratar, curar o prevenir ninguna enfermedad. Consulte siempre con un profesional de la salud calificado antes de usar cualquier producto o tratamiento.';

      // Mostrar promedio de estrellas justo debajo del título para no distraer
      const productRatingSummary = getProductRating(product.id);
      const averageStarsInline = createStarDisplay(productRatingSummary.average);

      // Construir HTML de blogs relacionados si existen
      let relatedBlogsHtml = '';
      if (product.related_blogs && product.related_blogs.length) {
        relatedBlogsHtml = `
          <div style="margin-top: 20px; border-top: 1px solid #eee; padding-top: 15px;">
            <h4>Info de las Hierbas:</h4>
            <ul class="related-blogs-list">
              ${product.related_blogs.map(blogRef => {
              // Intentar encontrar el blog completo por ID para asegurar que existe
              const relatedBlog = blogs.find(b => b.id === (blogRef.id || blogRef)); // Manejar si es objeto o solo ID
              const blogTitle = relatedBlog ? relatedBlog.title : (blogRef.title || 'Blog no encontrado'); // Usar título de referencia o del blog encontrado
              const blogId = relatedBlog ? relatedBlog.id : (blogRef.id || blogRef);
              // Solo crear enlace si se encontró el blog o se tiene un ID
              if (relatedBlog || blogRef.id || typeof blogRef === 'string') {
                 return `<li><a href="#" class="related-blog-link" data-blog-id="${escapeHtml(blogId)}">${escapeHtml(blogTitle)}</a></li>`;
              }
              return `<li>${escapeHtml(blogTitle)} (ID: ${escapeHtml(blogId)})</li>`; // Mostrar sin enlace si no se puede resolver
            }).join('')}
            </ul>
          </div>
        `;
      }

      modalBody.innerHTML = `
        <div class="modal-product-header">
        <h2>${escapeHtml(product.title)}</h2>
  <div class="product-image">
  <img src="${escapeHtml(product.image_path || './asset/img/logo_gris.jpeg')}" alt="${escapeHtml(product.title)}" loading="lazy" decoding="async" width="324" height="200" />
  </div> 
          <div class="modal-average-rating">
            <div class="average-stars-inline">${averageStarsInline}</div>
            <div class="average-text-inline">
              <span class="average-score-inline">${productRatingSummary.average}</span>/5
              <span class="rating-count-inline"> · ${productRatingSummary.count} ${productRatingSummary.count === 1 ? 'reseña' : 'reseñas'}</span>
            </div>
          </div>
          <div class="modal-actions">
            <button class="btn-share" data-product-id="${escapeHtml(product.id)}">
              <i class="bi bi-share"></i> Compartir
            </button>
            <button type="button" class="product-pedir-btn" data-id="${escapeHtml(product.id)}" aria-label="Agregar al canasto" title="Pedir">
                  <i class="bi bi-basket"></i> Pedir
                </button>
          </div>
        </div> 
        <p>${sanitizeRichHtml(product.description) || 'Descripción no disponible.'}</p>
        <button class="disclaimer-btn" title="Declinación de responsabilidad">
          <i class="bi bi-exclamation-triangle"></i> Descargo de responsabilidad
        </button>
        <div class="modal-disclaimer-container" style="display: none;">
          ${disclaimerText}
        </div>
        ${relatedBlogsHtml}
        ${createRatingSection(product.id)}
        <div id="blog-content-in-product" style="margin-top: 20px; border-top: 1px solid #eee; padding-top: 15px; display: none;">
          <h4>Detalle de la Hierba:</h4>
          <div id="blog-content-container"></div>
          <button class="btn" id="close-blog-content">Cerrar detalle</button>
        </div>
      `;
    // Agregar evento para el declinador de responsabilidad
    const disclaimerBtn = modalBody.querySelector('.disclaimer-btn');
    const disclaimerContainer = modalBody.querySelector('.modal-disclaimer-container');
    
    if (disclaimerBtn && disclaimerContainer) {
      disclaimerBtn.addEventListener('click', () => {
          disclaimerContainer.style.display = 
              disclaimerContainer.style.display === 'none' ? 'block' : 'none';
      });
    }
      // Agregar evento para el botón de compartir
    const shareBtn = modalBody.querySelector('.btn-share');
    if (shareBtn) {
      // Guardar el producto actual en una variable global para poder accederlo al volver
      window._currentSharedProduct = product;
      
      shareBtn.addEventListener('click', () => {
        shareProduct(product);
      });
    }
  
    // Función para cerrar el modal
    const close = () => {
      modal.classList.remove('visible');
      // Esperar a que termine la animación antes de ocultar completamente
      setTimeout(() => {
        modal.style.display = 'none';
        
        // Limpiar listeners de blogs relacionados al cerrar
        modalBody.querySelectorAll('.related-blog-link').forEach(link => {
          // Clonar y reemplazar para remover listeners anónimos previos si existen
          link.replaceWith(link.cloneNode(true)); 
        });
      }, 300); // Debe coincidir con la duración de la transición en CSS
      
      // Remover los event listeners para evitar duplicados
      closeModalX.removeEventListener('click', close);
      closeModalBtn.removeEventListener('click', close);
      window.removeEventListener('click', closeOutside);
    };
  
    // Función para cerrar al hacer clic fuera
    const closeOutside = (event) => {
      if (event.target === modal) {
        close();
      }
    };
  
    // Añadir listeners para los enlaces de blogs relacionados DESPUÉS de setear innerHTML
    modalBody.querySelectorAll('.related-blog-link').forEach(link => {
      link.addEventListener('click', (e) => {
        e.preventDefault();
        const blogId = link.dataset.blogId;
        const relatedBlog = blogs.find(b => b.id === blogId);

        const blogContentDiv = document.getElementById('blog-content-in-product');
        const blogContentContainer = document.getElementById('blog-content-container');

        if (!blogContentDiv || !blogContentContainer) {
          console.error('Elementos para mostrar blog no encontrados en el DOM');
          return;
        }

        // Rellenar contenido
        if (relatedBlog) {
          blogContentContainer.innerHTML = `
            <div class="blog-card">
              <h2>${escapeHtml(relatedBlog.title)}</h2>
              <p>${sanitizeRichHtml(relatedBlog.excerpt || relatedBlog.content) || 'Contenido no disponible'}</p>
            </div>
          `;
        } else {
          blogContentContainer.innerHTML = `
            <div class="blog-card">
              <div class="no-results">No se pudo encontrar el detalle del blog solicitado</div>
            </div>
          `;
        }

        // Crear/backdrop si no existe. Intentar insertarlo antes del contenedor flotante
        let backdrop = modal.querySelector('.blog-floating-backdrop');
        if (!backdrop) {
          backdrop = document.createElement('div');
          backdrop.className = 'blog-floating-backdrop';
          // blogContentDiv puede no ser hijo directo de `modal` -> usar su parentNode
          const refParent = blogContentDiv.parentNode;
          try {
            if (refParent && refParent.contains(blogContentDiv) && modal.contains(refParent)) {
              refParent.insertBefore(backdrop, blogContentDiv);
            } else {
              // fallback seguro
              modal.appendChild(backdrop);
            }
          } catch (err) {
            // En caso raro de que insertBefore falle, usar appendChild como respaldo
            modal.appendChild(backdrop);
            console.warn('Fallo insertBefore para backdrop, se usó appendChild como fallback', err);
          }
        }

        // Mostrar backdrop y tarjeta flotante
        backdrop.classList.add('visible');
        blogContentDiv.style.display = 'block';
        // Forzar reflow para activar la transición
        void blogContentDiv.offsetWidth;
        blogContentDiv.classList.add('visible');

        // Cerrar al clicar backdrop
        const handleBackdropClick = (ev) => {
          if (ev.target === backdrop) {
            closeBlogFloating();
          }
        };
        backdrop.addEventListener('click', handleBackdropClick);

        // Manejar botón cerrar dentro de la tarjeta
        const closeButton = document.getElementById('close-blog-content');
        if (closeButton) {
          // Reemplazar para evitar listeners duplicados
          const newClose = closeButton.cloneNode(true);
          closeButton.parentNode.replaceChild(newClose, closeButton);
          newClose.addEventListener('click', closeBlogFloating);
        }

        // Función para cerrar la tarjeta flotante
        function closeBlogFloating() {
          blogContentDiv.classList.remove('visible');
          backdrop.classList.remove('visible');
          // Esperar transición antes de ocultar
          setTimeout(() => {
            blogContentDiv.style.display = 'none';
            // remover backdrop para limpieza
            if (backdrop && backdrop.parentNode) backdrop.parentNode.removeChild(backdrop);
          }, 220);
          backdrop.removeEventListener('click', handleBackdropClick);
        }
      });
    });
    // Mostrar el modal con animación
    modal.style.display = 'flex';
    // Usar setTimeout para asegurar que se aplique la transición
    setTimeout(() => {
      modal.classList.add('visible');
    }, 10);

    // Inicializar el sistema de calificación con estrellas
    const ratingSection = modalBody.querySelector('.rating-section');
    if (ratingSection) {
        initializeStarRating(ratingSection);
    // Actualizar promedio real desde Firestore al abrir el modal
    fetchProductRating(product.id).catch(console.error);
    }
  
    // Agregar listeners para cerrar
    closeModalX.addEventListener('click', close);
    closeModalBtn.addEventListener('click', close);
    window.addEventListener('click', closeOutside);
  }// Función para compartir producto
  function shareProduct(product) {
    const shareData = {
      title: product.title,
      text: `¡Mira esta mezcla de La que tomo Yo!: ${product.title}`,
      url: `${window.location.origin}${window.location.pathname}?mezcla=${product.id}`
    };

    // Verificar si el dispositivo soporta la API Web Share
    if (!navigator.share) {
      // API de Web Share (dispositivos móviles)
      navigator.share(shareData)
        .catch(error => {
          console.log('Error al compartir:', error);
          // Si hay un error con la API Web Share, mostrar una notificación o fallback
          showShareFallback(shareData);
        });
    } else {
      // Fallback para navegadores de escritorio
      showShareFallback(shareData);
    }
  }
  // Función de fallback para compartir en dispositivos que no soporten la API Web Share
  function showShareFallback(shareData) {
    // Crear un menú de compartir personalizado con opciones comunes
    const modal = document.getElementById('generic-modal');
    const modalBody = document.getElementById('modal-body');
    
    // Guardar el producto actual del modal
    const productId = shareData.url.split('mezcla=')[1];
    
    // Intentar obtener el objeto producto completo de varias formas
    let currentProduct;
    
    // 1. Buscar en los productos renderizados en el DOM
    const productCard = document.querySelector(`.product-card[data-id="${productId}"]`);
    if (productCard) {
      // Crear un objeto básico si encontramos la tarjeta
      currentProduct = { id: productId, title: shareData.title };
    } 
    // 2. Si no se encuentra, crear un objeto básico con la información que tenemos
    else {
      currentProduct = { id: productId, title: shareData.title };
    }
    
    // Guardar una referencia global al producto para poder usarla al volver
    window._currentSharedProduct = currentProduct;
    
    // Guardar el contenido actual del modal para restaurarlo después
    const originalContent = modalBody.innerHTML;
    
    // Crear el contenido del menú de compartir
    modalBody.innerHTML = `
      <div class="share-menu">
        <h3>Compartir Mezcla</h3>
        <p>Elige una opción para compartir:</p>
        <div class="share-options">
          <button class="share-option" data-platform="facebook">
            <i class="bi bi-facebook"></i>
            Facebook
          </button>
          <button class="share-option" data-platform="whatsapp">
            <i class="bi bi-whatsapp"></i>
            WhatsApp
          </button>
          <button class="share-option" data-platform="twitter">
            <i class="bi bi-twitter-x"></i>
            X
          </button>
          <button class="share-option" data-platform="telegram">
            <i class="bi bi-telegram"></i>
            Telegram
          </button>
          <button class="share-option" data-platform="copy">
            <i class="bi bi-clipboard"></i>
            Copiar enlace
          </button>
        </div>
        <div class="copy-feedback" style="display: none;">
          ¡Enlace copiado al portapapeles!
        </div>
        <input type="hidden" id="current-product-id" value="${escapeHtml(productId || '')}">
      </div>
    `;
    
    // Añadir event listeners a los botones de compartir
    const shareOptions = modalBody.querySelectorAll('.share-option');
    shareOptions.forEach(option => {
      option.addEventListener('click', () => {
        const platform = option.dataset.platform;
        let shareUrl;
        
        switch(platform) {
          case 'facebook':
            shareUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareData.url)}`;
            window.open(shareUrl, '_blank', 'width=600,height=400');
            break;
          case 'whatsapp':
            shareUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(shareData.text + ' ' + shareData.url)}`;
            window.open(shareUrl, '_blank');
            break;
          case 'twitter':
            shareUrl = `https://x.com/intent/post?text=${encodeURIComponent(shareData.text)}&url=${encodeURIComponent(shareData.url)}`;
            window.open(shareUrl, '_blank', 'width=600,height=400');
            break;
          case 'telegram':
            shareUrl = `https://t.me/share/url?url=${encodeURIComponent(shareData.url)}&text=${encodeURIComponent(shareData.text)}`;
            window.open(shareUrl, '_blank');
            break;          case 'copy':
            // Copiar al portapapeles usando una solución más compatible
            try {
              // Crear un elemento de texto temporal
              const textArea = document.createElement('textarea');
              textArea.value = shareData.url;
              textArea.style.position = 'fixed'; // Evita afectar el diseño
              textArea.style.opacity = '0';
              document.body.appendChild(textArea);
              textArea.focus();
              textArea.select();

              // Ejecutar el comando de copia
              const successful = document.execCommand('copy');
              
              // Mostrar feedback
              const feedback = modalBody.querySelector('.copy-feedback');
              if (feedback) {
                feedback.style.display = 'block';
                setTimeout(() => {
                  feedback.style.display = 'none';
                }, 2000);
              }
              
              // Limpiar
              document.body.removeChild(textArea);
            } catch(err) {
              console.error('Error al copiar: ', err);
              // Intentar con la API moderna como respaldo
              navigator.clipboard.writeText(shareData.url)
                .then(() => {
                  const feedback = modalBody.querySelector('.copy-feedback');
                  if (feedback) {
                    feedback.style.display = 'block';
                    setTimeout(() => {
                      feedback.style.display = 'none';
                    }, 2000);
                  }
                })
                .catch(clipErr => {
                  console.error('Error al copiar con clipboard API: ', clipErr);
                  alert('No se pudo copiar el enlace. Por favor, cópialo manualmente.');
                });
            }
            break;
        }
      });
    });

   
    
    // Guardar el evento onclick original del botón de cerrar
    const closeModalX = document.getElementById('close-modal');
    const originalXClose = closeModalX.onclick;
    
    // Crear un nuevo botón de volver específicamente para el menú de compartir
    const shareMenuBackBtn = document.createElement('button');
    shareMenuBackBtn.className = 'btn btn-back';
    shareMenuBackBtn.textContent = 'Volver';
    shareMenuBackBtn.style.marginTop = '20px';
    
    // Añadir el botón de volver al menú de compartir
    const shareMenu = modalBody.querySelector('.share-menu');
    if (shareMenu) {
      shareMenu.appendChild(shareMenuBackBtn);
    }
    
    const handleBackClick = () => {
      // Restaurar contenido original del modal.
      // SEGURO TAL COMO ESTÁ: `originalContent` es el innerHTML que este mismo
      // modal ya mostraba, construido por `showProductDetail` con los campos
      // saneados (sanitizeRichHtml para el HTML enriquecido, escapeHtml para el
      // texto plano). Reasignarlo solo devuelve al DOM lo que ya estaba ahí;
      // "escaparlo" aquí rompería la ficha (se verían las entidades literales).
      // No "arreglar" esta línea.
      modalBody.innerHTML = originalContent;
    
      
      // Restaurar los event listeners de los elementos del contenido original
      
      // 1. Restaurar listener para el disclaimer
      const disclaimerBtn = modalBody.querySelector('.disclaimer-btn');
      const disclaimerContainer = modalBody.querySelector('.modal-disclaimer-container');
      if (disclaimerBtn && disclaimerContainer) {
        disclaimerBtn.addEventListener('click', () => {
          disclaimerContainer.style.display = 
              disclaimerContainer.style.display === 'none' ? 'block' : 'none';
        });
      }
        // 2. Restaurar listener para el botón de compartir
      const shareBtn = modalBody.querySelector('.btn-share');
      if (shareBtn) {
        shareBtn.addEventListener('click', () => {
          // Usar el producto guardado en la variable global para compartir
          const productToShare = window._currentSharedProduct;
          shareProduct(productToShare);
        });
      }
      
      // 3. Restaurar listeners para los blogs relacionados
      modalBody.querySelectorAll('.related-blog-link').forEach(link => {
        link.addEventListener('click', (e) => {
          e.preventDefault();
          const blogId = link.dataset.blogId;
          const relatedBlog = blogs.find(b => b.id === blogId);
          if (relatedBlog) {
            // Mostrar el blog...
            const blogContentDiv = document.getElementById('blog-content-in-product');
            const blogContentContainer = document.getElementById('blog-content-container');
            
            if (blogContentDiv && blogContentContainer) {
              blogContentContainer.innerHTML = `
                <h3>${escapeHtml(relatedBlog.title)}</h3>
                <p>${sanitizeRichHtml(relatedBlog.excerpt) || 'Contenido no disponible'}</p>
              `;
              blogContentDiv.style.display = 'block';
              blogContentDiv.scrollIntoView({ behavior: 'smooth', block: 'start' });
              
              const closeButton = document.getElementById('close-blog-content');
              if (closeButton) {
                const newCloseButton = closeButton.cloneNode(true);
                closeButton.parentNode.replaceChild(newCloseButton, closeButton);
                
                newCloseButton.addEventListener('click', () => {
                  blogContentDiv.style.display = 'none';
                });
              }
            }
          }
        });
      });
    };
    
    // Asignar evento al botón de volver del menú de compartir
    shareMenuBackBtn.addEventListener('click', handleBackClick);
    
  
  }
function adjustLandingCarouselMobile(rootSectionEl) {
  const isMobile = window.innerWidth <= 768;
  if (!isMobile) return;
  rootSectionEl.querySelectorAll('.carousel-indicator').forEach((indicator) => {
    indicator.style.width = '14px';
    indicator.style.height = '14px';
  });
}

/** Carrusel por sección (landing con varias categorías). */
function initializeCarousel(rootSectionEl, totalItems) {
  const track = rootSectionEl.querySelector('.carousel-track');
  const prevBtn = rootSectionEl.querySelector('.carousel-prev');
  const nextBtn = rootSectionEl.querySelector('.carousel-next');
  const carouselWrapper = rootSectionEl.querySelector('.carousel-wrapper');
  if (!track || !prevBtn || !nextBtn || !carouselWrapper) return;

  let currentSlide = 0;
  let visibleItems = getVisibleItems();
  let maxSlides = Math.max(0, totalItems - visibleItems);

  function getVisibleItems() {
    const containerWidth = track.parentElement.offsetWidth;
    if (containerWidth <= 480) return 1;
    if (containerWidth <= 768) return 1;
    if (containerWidth <= 1024) return 2;
    return 3;
  }

  function getItemWidth() {
    const containerWidth = track.parentElement.offsetWidth;
    const items = getVisibleItems();
    if (containerWidth <= 768) {
      return containerWidth - 40;
    }
    const gap = 24;
    return (containerWidth - gap * (items - 1)) / items;
  }

  function updateCarousel() {
    const indicators = rootSectionEl.querySelectorAll('.carousel-indicator');
    const isMobile = window.innerWidth <= 768;
    if (isMobile) {
      const translateX = -(currentSlide * 100);
      track.style.transform = `translateX(${translateX}%)`;
    } else {
      const itemWidth = getItemWidth();
      const gap = 24;
      const totalWidth = itemWidth + gap;
      const translateX = -(currentSlide * totalWidth);
      track.style.transform = `translateX(${translateX}px)`;
    }
    indicators.forEach((indicator, index) => {
      indicator.classList.toggle(
        'active',
        index >= currentSlide && index < currentSlide + visibleItems
      );
    });
    prevBtn.disabled = currentSlide === 0;
    nextBtn.disabled = currentSlide >= maxSlides;
  }

  function nextSlide() {
    if (currentSlide < maxSlides) {
      currentSlide++;
      updateCarousel();
    }
  }

  function prevSlide() {
    if (currentSlide > 0) {
      currentSlide--;
      updateCarousel();
    }
  }

  function goToSlide(slideIndex) {
    currentSlide = Math.min(slideIndex, maxSlides);
    updateCarousel();
  }

  nextBtn.addEventListener('click', nextSlide);
  prevBtn.addEventListener('click', prevSlide);

  rootSectionEl.querySelectorAll('.carousel-indicator').forEach((indicator, index) => {
    indicator.addEventListener('click', () => goToSlide(index));
  });

  let autoplayInterval;
  function startAutoplay() {
    autoplayInterval = setInterval(() => {
      if (currentSlide >= maxSlides) {
        currentSlide = 0;
      } else {
        currentSlide++;
      }
      updateCarousel();
    }, 5000);
  }
  function stopAutoplay() {
    clearInterval(autoplayInterval);
  }

  startAutoplay();
  carouselWrapper.addEventListener('mouseenter', stopAutoplay);
  carouselWrapper.addEventListener('mouseleave', startAutoplay);

  const onResize = () => {
    const newVisibleItems = getVisibleItems();
    const newMaxSlides = Math.max(0, totalItems - newVisibleItems);
    visibleItems = newVisibleItems;
    maxSlides = newMaxSlides;
    if (currentSlide > maxSlides) {
      currentSlide = maxSlides;
    }
    updateCarousel();
    adjustLandingCarouselMobile(rootSectionEl);
  };
  window.addEventListener('resize', onResize);

  updateCarousel();
  adjustLandingCarouselMobile(rootSectionEl);

  let startX = 0;
  let currentX = 0;
  let isDragging = false;

  track.addEventListener('touchstart', (e) => {
    startX = e.touches[0].clientX;
    isDragging = true;
    stopAutoplay();
  });

  track.addEventListener('touchmove', (e) => {
    if (!isDragging) return;
    currentX = e.touches[0].clientX;
    e.preventDefault();
  });

  track.addEventListener('touchend', () => {
    if (!isDragging) return;
    const diffX = startX - currentX;
    const threshold = 50;
    if (diffX > threshold) {
      nextSlide();
    } else if (diffX < -threshold) {
      prevSlide();
    }
    isDragging = false;
    startAutoplay();
  });

  const keyHandler = (e) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    if (!carouselWrapper.matches(':hover')) return;
    e.preventDefault();
    if (e.key === 'ArrowLeft') prevSlide();
    else nextSlide();
    stopAutoplay();
    setTimeout(startAutoplay, 3000);
  };
  document.addEventListener('keydown', keyHandler);

  prevBtn.setAttribute('aria-label', 'Producto anterior');
  nextBtn.setAttribute('aria-label', 'Producto siguiente');
  rootSectionEl.querySelectorAll('.carousel-indicator').forEach((indicator, index) => {
    indicator.setAttribute('aria-label', `Ir al producto ${index + 1}`);
  });
}

// Sistema de calificación con estrellas
function createRatingSection(productId) {
    const productRating = getProductRating(productId);
    const averageStars = createStarDisplay(productRating.average);
    
  return `
    <div class="rating-section">
  <!-- Formulario para nueva calificación (ordenado: estrellas → nombre opcional → comentario → acciones) -->
      <div class="new-rating-form">
        <h4 class="rating-title">¿Qué te pareció este producto?</h4>
        <div class="rating-help">
          <small>
            <i class="bi bi-info-circle"></i>
            La puntuación con estrellas es voluntaria, pero es el mínimo necesario para dejar una reseña.
          </small>
        </div>
        <!-- Estrellas primero: es lo principal (clasificar) -->
        <div class="star-rating" data-product-id="${escapeHtml(productId)}">
          ${[1, 2, 3, 4, 5].map(i => 
            `<span class="star" data-rating="${i}">★</span>`
          ).join('')}
        </div>
        <!-- Nombre opcional: dejar claro que es opcional para preservar anonimato -->
        <input class="rating-name" type="text" placeholder="Tu nombre (opcional)" maxlength="50" />
        <!-- Comentario: opcional -->
        <textarea 
          class="rating-comment" 
          placeholder="Comparte tu experiencia con este producto (opcional)..."
          maxlength="500"
        ></textarea>
        <div class="character-count">0/500</div>
        <div class="rating-actions">
          <button class="btn-rating cancel">
            <i class="bi bi-x-circle"></i>
            Cancelar
          </button>
          <button class="btn-rating save" disabled>
            <i class="bi bi-star-fill"></i>
            Guardar Calificación
          </button>
        </div>
        <div class="rating-success">
          <i class="bi bi-check-circle-fill"></i>
          ¡Gracias por tu calificación! Tu opinión nos ayuda a mejorar.
        </div>
      </div>

      <!-- Comentarios anteriores -->
      <div class="previous-ratings">
        <div class="ratings-header">
          <h4>Reseñas</h4>
          <button class="btn-toggle-comments" data-product-id="${escapeHtml(productId)}">
            <i class="bi bi-chevron-down"></i>
            Ver reseñas
          </button>
        </div>
        <div class="ratings-list" style="display: none;">
          <!-- Las reseñas se cargarán dinámicamente -->
        </div>
      </div>
    </div>
  `;
}

// Crear visualización de estrellas (solo lectura)
function createStarDisplay(rating) {
    const fullStars = Math.floor(rating);
    const hasHalfStar = rating % 1 >= 0.5;
    const emptyStars = 5 - fullStars - (hasHalfStar ? 1 : 0);
    
    let starsHtml = '';
    
    // Estrellas completas
    for (let i = 0; i < fullStars; i++) {
        starsHtml += '<span class="display-star full">★</span>';
    }
    
    // Media estrella
    if (hasHalfStar) {
        starsHtml += '<span class="display-star half">★</span>';
    }
    
    // Estrellas vacías
    for (let i = 0; i < emptyStars; i++) {
        starsHtml += '<span class="display-star empty">☆</span>';
    }
    
    return starsHtml;
}

// Crear lista de comentarios anteriores
async function createRatingsList(productId) {
  // Consulta a Firestore (inicializa DB e importa funciones dinámicamente)
  const db = await getDb();
  const query = getFirebaseFirestore().query;
  const collection = getFirebaseFirestore().collection;
  const where = getFirebaseFirestore().where;
  const orderBy = getFirebaseFirestore().orderBy;
  const getDocs = getFirebaseFirestore().getDocs;
  const q = query(
    collection(db, "productRatings"),
    where("productId", "==", productId),
    orderBy("timestamp", "desc")
  );
  const querySnapshot = await getDocs(q);
  const ratings = querySnapshot.docs.map(doc => doc.data());
  if (!ratings.length) {
    return '<div class="no-comments">Aún no hay comentarios para este producto. ¡Sé el primero en comentar!</div>';
  }
  return ratings.map(rating => {
    let date = rating.timestamp && rating.timestamp.toDate ? rating.timestamp.toDate() : new Date();
    const formattedDate = date.toLocaleDateString('es-ES', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
    const userInitial = rating.name ? rating.name[0].toUpperCase() : '?';
    const starsDisplay = createStarDisplay(rating.rating);
    return `
      <div class="rating-item">
        <div class="rating-item-header">
          <div class="user-avatar">${escapeHtml(userInitial)}</div>
          <div class="rating-item-info">
            <div class="rating-item-stars">${starsDisplay}</div>
            <div class="rating-item-date">${escapeHtml(formattedDate)}</div>
          </div>
        </div>
        <div class="rating-item-comment">${escapeHtml(rating.comment)}</div>
        <div class="rating-item-name">${escapeHtml(rating.name || '')}</div>
      </div>
    `;
  }).join('');
}

// Inicializar sistema de estrellas
function initializeStarRating(container) {
  const stars = container.querySelectorAll('.star');
  const saveBtn = container.querySelector('.btn-rating.save');
  const cancelBtn = container.querySelector('.btn-rating.cancel');
  const commentTextarea = container.querySelector('.rating-comment');
  const nameInput = container.querySelector('.rating-name');
  const characterCount = container.querySelector('.character-count');
  const successMessage = container.querySelector('.rating-success');
  const productId = container.querySelector('.star-rating').dataset.productId;
  const toggleCommentsBtn = container.querySelector('.btn-toggle-comments');
  const ratingsList = container.querySelector('.ratings-list');
  let selectedRating = 0;

  // Contador de caracteres
  commentTextarea.addEventListener('input', () => {
    const currentLength = commentTextarea.value.length;
    const maxLength = 500;
    characterCount.textContent = `${currentLength}/${maxLength}`;
    characterCount.classList.remove('warning', 'danger');
    if (currentLength > maxLength * 0.8) {
      characterCount.classList.add('warning');
    }
    if (currentLength > maxLength * 0.95) {
      characterCount.classList.add('danger');
    }
  });

  // Manejar hover y click en estrellas
  stars.forEach((star, index) => {
    star.addEventListener('mouseenter', () => {
      highlightStars(index + 1);
    });
    star.addEventListener('click', () => {
      selectedRating = index + 1;
      setSelectedStars(selectedRating);
      saveBtn.disabled = false; // Habilitar botón guardar
    });
  });

  // Restaurar estrellas al salir del hover
  container.querySelector('.star-rating').addEventListener('mouseleave', () => {
    setSelectedStars(selectedRating);
  });

  // Toggle comentarios anteriores
  if (toggleCommentsBtn && ratingsList) {
    toggleCommentsBtn.addEventListener('click', async () => {
      const isVisible = ratingsList.style.display !== 'none';
      ratingsList.style.display = isVisible ? 'none' : 'block';
      const icon = toggleCommentsBtn.querySelector('i');
      const text = toggleCommentsBtn.childNodes[1];
      if (isVisible) {
        icon.className = 'bi bi-chevron-down';
        text.textContent = ' Ver comentarios';
      } else {
        icon.className = 'bi bi-chevron-up';
        text.textContent = ' Ocultar comentarios';
        // Cargar comentarios desde Firestore
        ratingsList.innerHTML = '<div class="loading">Cargando comentarios...</div>';
        const html = await createRatingsList(productId);
        ratingsList.innerHTML = html;
      }
    });
  }

  // Guardar calificación (nombre ahora es opcional; si está vacío se usará 'Anónimo')
  saveBtn.addEventListener('click', async () => {
    if (selectedRating === 0) {
      showNotification('Por favor selecciona una calificación', 'warning');
      return;
    }
    let name = '';
    if (nameInput) name = nameInput.value.trim();
    if (!name) name = 'Anónimo'; // nombre opcional
    saveBtn.disabled = true;
    saveBtn.innerHTML = '<i class="bi bi-hourglass-split"></i> Guardando...';
    const comment = commentTextarea.value.trim();
    try {
      await saveRating(productId, selectedRating, comment, name);
      successMessage.style.display = 'block';
      container.querySelector('.star-rating').style.display = 'none';
      commentTextarea.style.display = 'none';
      if (nameInput) nameInput.style.display = 'none';
      characterCount.style.display = 'none';
      container.querySelector('.rating-actions').style.display = 'none';
      // Actualizar el resumen de calificaciones (opcional: recargar promedio desde Firestore)
      // updateRatingSummary(container, productId);
      // Refrescar promedio desde Firestore para mostrar el resultado correcto
      try {
        await fetchProductRating(productId);
        // Si la lista de comentarios está visible, recargarla
        if (ratingsList && ratingsList.style.display !== 'none') {
          ratingsList.innerHTML = '<div class="loading">Cargando comentarios...</div>';
          const html = await createRatingsList(productId);
          ratingsList.innerHTML = html;
        }
      } catch (err) {
        console.warn('No se pudo actualizar el promedio desde Firestore:', err);
      }

      setTimeout(() => {
        resetRatingForm();
      }, 3000);
    } catch (error) {
      console.error('Error al guardar calificación:', error);
      showNotification('Error al guardar la calificación. Intenta nuevamente.', 'error');
      saveBtn.disabled = false;
      saveBtn.innerHTML = '<i class="bi bi-star-fill"></i> Guardar Calificación';
    }
  });

  // Cancelar calificación
  cancelBtn.addEventListener('click', () => {
    resetRatingForm();
  });

  function highlightStars(rating) {
    stars.forEach((star, index) => {
      star.classList.toggle('active', index < rating);
    });
  }
  function setSelectedStars(rating) {
    stars.forEach((star, index) => {
      star.classList.toggle('active', index < rating);
    });
  }
  function resetRatingForm() {
    selectedRating = 0;
    setSelectedStars(0);
    commentTextarea.value = '';
    nameInput.value = '';
    characterCount.textContent = '0/500';
    characterCount.classList.remove('warning', 'danger');
    successMessage.style.display = 'none';
    container.querySelector('.star-rating').style.display = 'flex';
    commentTextarea.style.display = 'block';
    nameInput.style.display = 'block';
    characterCount.style.display = 'block';
    container.querySelector('.rating-actions').style.display = 'flex';
    saveBtn.disabled = true;
    saveBtn.innerHTML = '<i class="bi bi-star-fill"></i> Guardar Calificación';
  }
}

// Guardar calificación en Firestore (usa getDb e import dinámico)
async function saveRating(productId, rating, comment, name) {
  try {
    if (!name || !name.trim()) throw new Error('El nombre es obligatorio');
    const dbInstance = await getDb();
    const firestore = getFirebaseFirestore();
    const addDoc = firestore.addDoc;
    const collection = firestore.collection;
    const serverTimestamp = firestore.serverTimestamp;
    const ratingData = {
      productId,
      rating,
      comment: comment || '',
      name: name.trim(),
      timestamp: serverTimestamp()
    };
    await addDoc(collection(dbInstance, 'productRatings'), ratingData);
    showNotification('¡Calificación guardada! Gracias por tu opinión', 'success');
    return ratingData;
  } catch (error) {
    showNotification('Error al guardar la calificación. Intenta nuevamente.', 'error');
    throw error;
  }
}

// Generar ID único para calificaciones
function generateRatingId() {
    return 'rating_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
}

// Generar ID único de usuario (simplificado)
function generateUserId() {
    let userId = localStorage.getItem('tempUserId');
    if (!userId) {
        userId = 'user_' + Math.random().toString(36).substr(2, 9) + '_' + Date.now();
        localStorage.setItem('tempUserId', userId);
    }
    return userId;
}

// Obtener calificación promedio de un producto
function getProductRating(productId) {
    const ratings = JSON.parse(localStorage.getItem('productRatings') || '[]');
    const productRatings = ratings.filter(r => r.productId === productId);
    
    if (productRatings.length === 0) {
        return { average: 0, count: 0 };
    }
    
    const sum = productRatings.reduce((acc, r) => acc + r.rating, 0);
    const average = (sum / productRatings.length).toFixed(1);
    
    return {
        average: parseFloat(average),
        count: productRatings.length
    };
}

// Función para mostrar notificaciones (simplificada)
function showNotification(message, type = 'info') {
    // Crear elemento de notificación
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.innerHTML = `
        <div class="notification-content">
            <i class="notification-icon bi bi-${getNotificationIcon(type)}"></i>
            <span class="notification-message">${escapeHtml(message)}</span>
        </div>
        <button class="notification-close" onclick="this.parentElement.remove()">
            <i class="bi bi-x"></i>
        </button>
    `;
    
    // Agregar al contenedor de notificaciones o crear uno
    let container = document.querySelector('.notification-container');
    if (!container) {
        container = document.createElement('div');
        container.className = 'notification-container';
        document.body.appendChild(container);
    }
    
    container.appendChild(notification);
    
    // Auto-remover después de 5 segundos
    setTimeout(() => {
        if (notification.parentElement) {
            notification.remove();
        }
    }, 5000);
}

function getNotificationIcon(type) {
    const icons = {
        success: 'check-circle',
        error: 'exclamation-triangle',
        warning: 'exclamation-triangle',
        info: 'info-circle'
    };
    return icons[type] || 'info-circle';
}

// Consultar Firestore para obtener promedio y conteo reales y actualizar la UI
async function fetchProductRating(productId) {
  try {
    const dbInstance = await getDb();
    const firestore = getFirebaseFirestore();
    const query = firestore.query;
    const collection = firestore.collection;
    const where = firestore.where;
    const getDocs = firestore.getDocs;
    const q = query(collection(dbInstance, 'productRatings'), where('productId', '==', productId));
    const snapshot = await getDocs(q);
    const docs = snapshot.docs.map(d => d.data());
    const count = docs.length;
    const average = count === 0 ? 0 : (docs.reduce((s, r) => s + (r.rating || 0), 0) / count);

    // Actualizar elementos del modal si existen
    const modal = document.getElementById('generic-modal');
    if (!modal) return { average: parseFloat(average.toFixed(1)), count };
    const avgStarsContainers = modal.querySelectorAll('.average-stars, .average-stars-inline');
    const avgScoreEls = modal.querySelectorAll('.average-score, .average-score-inline');
    const ratingCountEls = modal.querySelectorAll('.rating-count, .rating-count-inline');

    const starsHtml = createStarDisplay(parseFloat(average.toFixed(1)));
    avgStarsContainers.forEach(el => { el.innerHTML = starsHtml; });
    avgScoreEls.forEach(el => { el.textContent = parseFloat(average.toFixed(1)); });
    ratingCountEls.forEach(el => {
      if (el.classList.contains('rating-count-inline')) {
        el.textContent = ` · ${count} ${count === 1 ? 'reseña' : 'reseñas'}`;
      } else {
        el.textContent = `(${count} ${count === 1 ? 'calificación' : 'calificaciones'})`;
      }
    });

    // Si hay reseñas, desplegarlas automáticamente dentro del modal
    if (count > 0) {
      const ratingsList = modal.querySelector('.ratings-list');
      const toggleBtn = modal.querySelector('.btn-toggle-comments');
      if (ratingsList) {
        ratingsList.style.display = 'block';
        ratingsList.innerHTML = '<div class="loading">Cargando reseñas...</div>';
        try {
          const html = await createRatingsList(productId);
          ratingsList.innerHTML = html;
        } catch (err) {
          ratingsList.innerHTML = '<div class="no-comments">No se pudieron cargar las reseñas.</div>';
        }
      }
      if (toggleBtn) {
        const icon = toggleBtn.querySelector('i');
        icon.className = 'bi bi-chevron-up';
        toggleBtn.childNodes[1] && (toggleBtn.childNodes[1].textContent = ' Ocultar reseñas');
      }
    }

    return { average: parseFloat(average.toFixed(1)), count };
  } catch (error) {
    console.error('fetchProductRating error:', error);
    throw error;
  }
}


