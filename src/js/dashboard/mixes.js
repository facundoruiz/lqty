import { getDb } from '../../firebase-config.js';
import { escapeHtml } from '../utils/sanitize.js';

// Las referencias a colecciones se inicializan dinámicamente cuando se necesitan
let mixesCollectionRef = null; // Colección para las mezclas de usuarios
let herbsCollectionRef = null; // Colección de hierbas (blogs)

let currentUserMixes = []; // Para mantener el estado de las mezclas cargadas
let availableHerbs = []; // Para mantener las hierbas disponibles para selección

// Referencias a elementos del DOM
let mixModalElement;
let mixFormElement;
let mixModalTitleElement;
let mixIdInput;
let herbsSelectionContainer;
let userMixesListElement;
let emptyMixesElement;
let loadingIndicatorMixes;
let searchHerbsInput;
let selectedHerbsCount;
let selectedHerbsText;

// Inicializar referencias a elementos del DOM
const initDOMReferences = () => {
    userMixesListElement = document.getElementById('user-mixes-list');
    emptyMixesElement = document.getElementById('empty-mixes');
    loadingIndicatorMixes = document.querySelector('#mixes .loading-indicator');
    
    mixModalElement = document.getElementById('mix-modal');
    mixFormElement = document.getElementById('mix-form');
    mixModalTitleElement = document.getElementById('mix-modal-title');
    mixIdInput = document.getElementById('mix-id');
    herbsSelectionContainer = document.getElementById('herbs-selection-container');
    searchHerbsInput = document.getElementById('search-herbs');
    selectedHerbsCount = document.getElementById('selected-herbs-count');
    selectedHerbsText = document.getElementById('selected-herbs-text');
};

// Función para mostrar/ocultar el indicador de carga
const showLoadingMixes = (show) => {
    if (loadingIndicatorMixes) {
        loadingIndicatorMixes.style.display = show ? 'block' : 'none';
    }
};

// Función para mostrar/ocultar el estado de mezclas vacías
const showEmptyMixesState = (show) => {
    initDOMReferences(); // Asegurar que tenemos la referencia
    if (emptyMixesElement) {
        emptyMixesElement.style.display = show ? 'flex' : 'none';
    }
};

// Actualizar el contador de hierbas seleccionadas
const updateSelectedHerbsCount = () => {
    // Asegurar que tenemos las referencias DOM actualizadas
    if (!selectedHerbsCount || !selectedHerbsText) {
        initDOMReferences();
    }
    
    if (!selectedHerbsCount || !selectedHerbsText) return;
    
    const count = document.querySelectorAll('#herbs-selection-container input[name="selectedHerbs"]:checked').length;
    selectedHerbsCount.textContent = count;
    
    if (count === 0) {
        selectedHerbsText.textContent = "hierbas seleccionadas";
    } else if (count === 1) {
        selectedHerbsText.textContent = "hierba seleccionada";
    } else {
        selectedHerbsText.textContent = "hierbas seleccionadas";
    }
};

// Buscar hierbas por nombre
const searchHerbs = (searchTerm) => {
    const herbItems = document.querySelectorAll('.herb-item');
    
    if (searchTerm.trim() === '') {
        // Si el campo de búsqueda está vacío, mostrar todas las hierbas
        herbItems.forEach(item => {
            item.classList.remove('hidden');
        });
        return;
    }
    
    const searchTermLower = searchTerm.toLowerCase().trim();
    
    herbItems.forEach(item => {
        const herbName = item.querySelector('label').textContent.toLowerCase();
        if (herbName.includes(searchTermLower)) {
            item.classList.remove('hidden');
        } else {
            item.classList.add('hidden');
        }
    });
};

// Filtrar hierbas por categoría
const filterHerbsByCategory = (category) => {
    const herbItems = document.querySelectorAll('.herb-item');
    
    if (category === 'all') {
        herbItems.forEach(item => {
            item.classList.remove('hidden');
        });
        return;
    }
    
    herbItems.forEach(item => {
        const herbCategories = item.dataset.categories ? item.dataset.categories.split(',') : [];
        if (herbCategories.includes(category)) {
            item.classList.remove('hidden');
        } else {
            item.classList.add('hidden');
        }
    });
};

// Mostrar modal con detalles de la hierba
const showHerbDetailsModal = (herbId) => {
    const herb = availableHerbs.find(h => h.id === herbId);
    if (!herb) return;

    const modal = document.getElementById('herb-details-modal');
    const herbName = document.getElementById('herb-details-name');
    const herbImage = document.getElementById('herb-details-image');
    const herbDescription = document.getElementById('herb-details-description');

    herbName.textContent = herb.title || herb.name || 'Sin nombre';
    herbDescription.textContent = herb.content || herb.description || 'Sin descripción disponible';
    
    let imageUrl = herb.image_path || herb.image || herb.thumbnail || '';
    if (imageUrl && !imageUrl.startsWith('http')) {
        imageUrl = `./uploads/blogs/${imageUrl}`;
    }
    herbImage.src = imageUrl || './asset/img/logo.png';
    herbImage.onerror = () => { herbImage.src = './asset/img/logo.png'; };

    modal.classList.add('show');
};

// Cerrar modal de detalles
const closeHerbDetailsModal = () => {
    const modal = document.getElementById('herb-details-modal');
    modal.classList.remove('show');
};

// Cargar hierbas disponibles para selección en el modal
export const loadHerbsForSelection = async () => {
    initDOMReferences(); // Asegurar que tenemos referencias
    
    if (!herbsSelectionContainer) {
        console.warn("El contenedor para selección de hierbas no fue encontrado en el DOM.");
        return;
    }
    
    try {
        // Limpiar contenedor y mostrar indicador de carga
        const loadingIndicator = document.querySelector('#herbs-selection-container .loading-indicator');
        const herbsGrid = document.querySelector('#herbs-selection-container .herbs-grid');
        
        if (loadingIndicator) loadingIndicator.style.display = 'block';
        if (herbsGrid) herbsGrid.innerHTML = '';
        
        const db = await getDb();
        const collection = window.firebase.firestore.collection;
        const getDocs = window.firebase.firestore.getDocs;
        
        // Forzar recarga de hierbas cada vez para asegurar datos frescos
        try {
            const querySnapshot = await getDocs(collection(db, 'blogs'));
            availableHerbs = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            console.log('Hierbas cargadas:', availableHerbs.length);
        } catch (error) {
            console.error("Error al obtener blogs de Firebase:", error);
            if (loadingIndicator) loadingIndicator.style.display = 'none';
            if (herbsGrid) {
                herbsGrid.innerHTML = '<p class="no-herbs" style="padding: 20px; text-align: center; color: #c17e3e;">Error al cargar las hierbas. Intenta nuevamente.</p>';
            }
            return;
        }
        
        if (availableHerbs.length === 0) {
            if (herbsGrid) {
                herbsGrid.innerHTML = '<p class="no-herbs" style="padding: 20px; text-align: center; color: #999;">No hay hierbas disponibles para seleccionar.</p>';
            }
            if (loadingIndicator) loadingIndicator.style.display = 'none';
            return;
        }

        // Ordenar hierbas por nombre
        availableHerbs.sort((a, b) => {
            const nameA = (a.title || a.name || '').toLowerCase();
            const nameB = (b.title || b.name || '').toLowerCase();
            return nameA.localeCompare(nameB);
        });

        // Crear elementos para cada hierba
        availableHerbs.forEach(herb => {
            const herbItem = document.createElement('div');
            herbItem.classList.add('herb-item');
            
            // Asignar categorías como datos para filtrar luego
            let categories = [];
            if (herb.categories && Array.isArray(herb.categories)) {
                categories = herb.categories;
            } else if (herb.tags && Array.isArray(herb.tags)) {
                categories = herb.tags;
            }
            herbItem.dataset.categories = categories.join(',').toLowerCase();
            herbItem.dataset.herbId = herb.id;
            
            // Crear checkbox con imagen y nombre
            const herbName = herb.title || herb.name || 'Sin nombre';
            let imageUrl = herb.image || herb.thumbnail || '';
            
            // Si la imagen tiene ruta absoluta, la usamos, si no, generamos una ruta relativa
            if (imageUrl && !imageUrl.startsWith('http')) {
                imageUrl = `./uploads/blogs/thumb_${imageUrl}`;
            }
            
            // Los valores interpolados vienen de Firestore: un " en imageUrl o en
            // herbName cerraría el atributo y permitiría inyectar onerror. Se escapan
            // con escapeHtml, que el navegador decodifica al leer el atributo, así que
            // la imagen y el emparejamiento label/input siguen funcionando igual.
            herbItem.innerHTML = `
                <input type="checkbox" id="herb-${escapeHtml(herb.id)}" name="selectedHerbs" value="${escapeHtml(herb.id)}">
                ${imageUrl ? `<img src="${escapeHtml(imageUrl)}" alt="${escapeHtml(herbName)}" class="herb-thumbnail" onerror="this.src='./asset/img/logo.png';" onclick="event.stopPropagation();" style="cursor: pointer;" title="Click para ver detalles">` : ''}
                <label for="herb-${escapeHtml(herb.id)}">${escapeHtml(herbName)}</label>
            `;
            
            // Agregar listener para ver detalles al hacer click en la imagen
            const thumbImg = herbItem.querySelector('.herb-thumbnail');
            if (thumbImg) {
                thumbImg.addEventListener('click', (e) => {
                    e.stopPropagation();
                    showHerbDetailsModal(herb.id);
                });
            }
            
            // Agregar listener para el cambio de estado del checkbox
            herbItem.querySelector('input[type="checkbox"]').addEventListener('change', (e) => {

                if (e.target.checked) {
                    herbItem.classList.add('selected');
                } else {
                    herbItem.classList.remove('selected');
                }
                updateSelectedHerbsCount();
            });
            
            if (herbsGrid) {
                herbsGrid.appendChild(herbItem);
            }
        });
        
        // Ocultar indicador de carga
        if (loadingIndicator) loadingIndicator.style.display = 'none';

        // Configurar búsqueda en tiempo real
        const searchInput = document.getElementById('search-herbs');
        if (searchInput) {
            searchInput.value = ''; // Limpiar búsqueda anterior
            searchInput.addEventListener('input', (e) => {
                searchHerbs(e.target.value);
            });
        }

        // Configurar listeners para filtros
        const filterButtons = document.querySelectorAll('.filter-btn');
        filterButtons.forEach(btn => {
            btn.addEventListener('click', (e) => {
                // Remover clase active de todos los botones
                document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
                // Agregar clase active al botón clickeado
                btn.classList.add('active');
                // Filtrar hierbas
                filterHerbsByCategory(btn.dataset.filter);
            });
        });

        // Asegurar que el primer filtro (Todas) esté activo
        const firstFilterBtn = document.querySelector('.filter-btn[data-filter="all"]');
        if (firstFilterBtn) {
            firstFilterBtn.classList.add('active');
        }

        // Cerrar modal de detalles cuando se hace click fuera
        const herbDetailsModal = document.getElementById('herb-details-modal');
        if (herbDetailsModal) {
            herbDetailsModal.addEventListener('click', (e) => {
                if (e.target === herbDetailsModal) {
                    closeHerbDetailsModal();
                }
            });
        }

        // Cerrar modal de detalles cuando se hace click en el botón cerrar
        const closeHerbModalBtn = document.getElementById('close-herb-modal');
        if (closeHerbModalBtn) {
            closeHerbModalBtn.addEventListener('click', closeHerbDetailsModal);
        }

    } catch (error) {
        console.error("Error al cargar hierbas para selección:", error);
        const loadingIndicator = document.querySelector('#herbs-selection-container .loading-indicator');
        const herbsGrid = document.querySelector('#herbs-selection-container .herbs-grid');
        if (herbsGrid) {
            herbsGrid.innerHTML = `
                <div style="padding: 20px; text-align: center;">
                    <p class="error-message" style="color: #c17e3e; margin-bottom: 10px;">Error al cargar las hierbas para selección.</p>
                    <p class="error-details" style="color: #999; font-size: 0.9rem;">Detalles: ${escapeHtml(error.message)}</p>
                </div>
            `;
        }
        if (loadingIndicator) loadingIndicator.style.display = 'none';
    }
};

// Cargar mezclas del usuario desde Firestore
export const loadUserMixes = async (userId) => {
    initDOMReferences(); // Asegurar que tenemos las referencias DOM
    
    showLoadingMixes(true);
    showEmptyMixesState(false);
    
    if (!userMixesListElement) {
        console.warn("El contenedor de mezclas del usuario no fue encontrado en el DOM.");
        return;
    }
    
    userMixesListElement.innerHTML = ''; // Limpiar lista antes de cargar
    
    try {
        // Intentar cargar mezclas con ordenación por fecha
        try {
            const db = await getDb();
                const collection = window.firebase.firestore.collection;
                const query = window.firebase.firestore.query;
                const where = window.firebase.firestore.where;
                const orderBy = window.firebase.firestore.orderBy;
                const getDocs = window.firebase.firestore.getDocs;
            mixesCollectionRef = collection(db, 'userMixes');
            const q = query(mixesCollectionRef, where('userId', '==', userId), orderBy('createdAt', 'desc'));
            const querySnapshot = await getDocs(q);
            currentUserMixes = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        } catch (indexError) {
            // Si hay un error de índice, intentamos una consulta más simple
            console.warn('Error con índice compuesto, intentando consulta sin ordenación');
            const db = await getDb();
                const collection = window.firebase.firestore.collection;
                const query = window.firebase.firestore.query;
                const where = window.firebase.firestore.where;
                const getDocs = window.firebase.firestore.getDocs;
            mixesCollectionRef = collection(db, 'userMixes');
            const simpleQuery = query(mixesCollectionRef, where('userId', '==', userId));
            const simpleSnapshot = await getDocs(simpleQuery);
            currentUserMixes = simpleSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            // Ordenar manualmente
            currentUserMixes.sort((a, b) => {
                if (!a.createdAt || !b.createdAt) return 0;
                return b.createdAt.seconds - a.createdAt.seconds;
            });
        }
        
        // Si no hay hierbas cargadas, cargarlas ahora para mostrar nombres en lugar de IDs
        if (availableHerbs.length === 0) {
            try {
                const db = await getDb();
                const collection = window.firebase.firestore.collection;
                const getDocs = window.firebase.firestore.getDocs;
                const herbsSnapshot = await getDocs(collection(db, 'blogs'));
                availableHerbs = herbsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            } catch (error) {
                console.error("Error al cargar hierbas para mostrar nombres en mezclas:", error);
            }
        }
        
        displayUserMixes(currentUserMixes);
    } catch (error) {
        console.error("Error al cargar mezclas del usuario:", error);
        if (userMixesListElement) {
            userMixesListElement.innerHTML = `
                <div class="error-message">
                    <p>Error al cargar las mezclas.</p>
                    <p class="error-details">Detalles: ${escapeHtml(error.message)}</p>
                    <button id="retry-load-mixes" class="btn btn-primary">
                        Intentar nuevamente
                    </button>
                </div>
            `;
            
            // Agregar listener para el botón de reintentar
            const retryBtn = document.getElementById('retry-load-mixes');
            if (retryBtn) {
                retryBtn.addEventListener('click', () => loadUserMixes(userId));
            }
        }
    } finally {
        showLoadingMixes(false);
    }
};

// Mostrar mezclas del usuario en el DOM
export const displayUserMixes = (mixesToDisplay) => {
    initDOMReferences(); // Asegurar que tenemos las referencias DOM
    
    if (!userMixesListElement) return;
    userMixesListElement.innerHTML = ''; // Limpiar la lista actual
    
    if (mixesToDisplay.length === 0) {
        showEmptyMixesState(true);
        return;
    }
    
    showEmptyMixesState(false);

    // Crear contenedor grid para mostrar mezclas en columnas
    const mixesGrid = document.createElement('div');
    mixesGrid.classList.add('mixes-grid');
    userMixesListElement.appendChild(mixesGrid);

    mixesToDisplay.forEach(mix => {
        const mixItem = document.createElement('div');
        mixItem.classList.add('mix-card');
        mixItem.dataset.id = mix.id;

        // Mostrar nombres de hierbas en lugar de solo IDs
        const herbNames = mix.selectedHerbs && Array.isArray(mix.selectedHerbs) ? 
            mix.selectedHerbs.map(herbId => {
                const foundHerb = availableHerbs.find(h => h.id === herbId);
                return foundHerb ? (foundHerb.title || foundHerb.name || 'Hierba') : 'Hierba';
            }).join(', ') : 'Ninguna hierba seleccionada';

        // Formatear fecha
        const createdDate = mix.createdAt ? 
            new Date(mix.createdAt.seconds * 1000).toLocaleDateString('es-ES', {
                day: '2-digit',
                month: 'short',
                year: 'numeric'
            }) : 
            'Fecha desconocida';

        // Crear el HTML para la tarjeta de mezcla
        mixItem.innerHTML = `
            <div class="mix-card-header">
                <h3 class="mix-name">${escapeHtml(mix.mixName)}</h3>
                <div class="mix-actions">
                    <button class="btn-icon edit-mix-btn" title="Editar mezcla">
                        <i class="bi bi-pencil"></i>
                    </button>
                    <button class="btn-icon continue-iteration-btn" title="Continuar iteración">
                        <i class="bi bi-arrow-right-circle"></i>
                    </button>
                    <button class="btn-icon delete-mix-btn" title="Eliminar mezcla">
                        <i class="bi bi-trash"></i>
                    </button>
                </div>
            </div>
            <div class="mix-card-body">
                <p class="mix-description">${escapeHtml(mix.mixDescription || 'Sin descripción')}</p>
                <div class="mix-herbs-container">
                    <h4>Hierbas:</h4>
                    <ul class="mix-herbs-list">
                        ${mix.selectedHerbs && Array.isArray(mix.selectedHerbs) ? 
                            mix.selectedHerbs.map(herbId => {
                                const foundHerb = availableHerbs.find(h => h.id === herbId);
                                const herbName = foundHerb ? (foundHerb.title || foundHerb.name || 'Hierba') : 'Hierba';
                                return `<li>${escapeHtml(herbName)}</li>`;
                            }).join('') : 
                            '<li>Ninguna hierba seleccionada</li>'
                        }
                    </ul>
                </div>
            </div>
            <div class="mix-card-footer">
                <span class="mix-date"><i class="bi bi-calendar3"></i> ${createdDate}</span>
                <button class="btn-share" title="Compartir por WhatsApp">
                    <i class="bi bi-whatsapp"></i> Compartir
                </button>
            </div>
        `;
        
        // Agregar listeners para los botones
        mixItem.querySelector('.edit-mix-btn').addEventListener('click', () => openMixModal(mix.id));
        mixItem.querySelector('.delete-mix-btn').addEventListener('click', () => {
            // Mostrar confirmación antes de eliminar
            if (confirm(`¿Estás seguro de que deseas eliminar la mezcla "${mix.mixName}"?`)) {
                const userId = mix.userId;
                deleteMix(mix.id, userId);
            }
        });
        
        // Agregar listener para el botón de compartir por WhatsApp
        const shareBtn = mixItem.querySelector('.btn-share');
        if (shareBtn) {
            shareBtn.addEventListener('click', () => {
                const text = `*${mix.mixName}*\n${mix.mixDescription || ''}\n\nHierbas: ${herbNames}\n\nCompartido desde La que tomo Yo!`;
                const encodedText = encodeURIComponent(text);
                const whatsappUrl = `https://wa.me/?text=${encodedText}`;
                window.open(whatsappUrl, '_blank');
            });
        }        
        mixesGrid.appendChild(mixItem);
    });
};

// Abrir modal de mezcla (para crear o editar)
export const openMixModal = async (mixId = null) => {
    try {
        initDOMReferences(); // Asegurar que tenemos las referencias actualizadas
        
        // Mostrar el modal con clase para animación
        if (mixModalElement) {
            mixModalElement.style.display = 'block';
            
            // Agregar clase para animación después de un breve delay
            setTimeout(() => {
                mixModalElement.classList.add('visible');
            }, 10);
        } else {
            console.error('No se encontró el modal en el DOM');
            return;
        }
        
        // Reiniciar el formulario
        if (mixFormElement) mixFormElement.reset();
          // Cargar las hierbas disponibles
        await loadHerbsForSelection();
        
        // Inicializar el contador de hierbas (importante para casos de nueva mezcla)
        setTimeout(() => {
            updateSelectedHerbsCount();
        }, 50);
          // Configurar el modal según sea crear o editar
        if (mixId) {
            // Editar mezcla existente
            mixModalTitleElement.textContent = 'Editar Mezcla';
            
            const mix = currentUserMixes.find(m => m.id === mixId);
            if (mix) {
                // Llenar datos del formulario
                document.getElementById('mix-name').value = mix.mixName || '';
                document.getElementById('mix-description').value = mix.mixDescription || '';
                document.getElementById('mix-id').value = mixId;
                
                // Esperar un poco para asegurar que las hierbas se hayan cargado
                setTimeout(() => {
                    // Primero desmarcar todas las hierbas
                    document.querySelectorAll('.herb-item input[type="checkbox"]').forEach(checkbox => {
                        checkbox.checked = false;
                        checkbox.closest('.herb-item')?.classList.remove('selected');
                    });
                    
                    // Marcar hierbas seleccionadas
                    if (mix.selectedHerbs && Array.isArray(mix.selectedHerbs)) {
                        document.querySelectorAll('.herb-item input[type="checkbox"]').forEach(checkbox => {
                            if (mix.selectedHerbs.includes(checkbox.value)) {
                                checkbox.checked = true;
                                checkbox.closest('.herb-item')?.classList.add('selected');
                            }
                        });
                    }
                    
                    // Actualizar el contador después de marcar las hierbas
                    updateSelectedHerbsCount();
                }, 100);
            }} else {
            // Crear nueva mezcla
            mixModalTitleElement.textContent = 'Crear Nueva Mezcla';
            document.getElementById('mix-id').value = '';
            
            // Asegurar que todas las hierbas estén desmarcadas
            document.querySelectorAll('.herb-item input[type="checkbox"]').forEach(checkbox => {
                checkbox.checked = false;
                checkbox.closest('.herb-item')?.classList.remove('selected');
            });
            
            // Actualizar contador a 0
            updateSelectedHerbsCount();
        }
        
        // Configurar eventos para búsqueda y filtros de hierbas
        if (searchHerbsInput) {
            searchHerbsInput.addEventListener('input', (e) => {
                searchHerbs(e.target.value);
            });
        }
        
        // Configurar filtros de categorías
        document.querySelectorAll('.herbs-filter .filter-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                // Remover clase active de todos los botones
                document.querySelectorAll('.herbs-filter .filter-btn').forEach(b => {
                    b.classList.remove('active');
                });
                
                // Agregar clase active al botón clickeado
                e.target.classList.add('active');
                
                // Filtrar hierbas por categoría
                filterHerbsByCategory(e.target.dataset.filter);
            });
        });
        
        // Configurar botón de cancelar
        const cancelBtn = document.getElementById('cancel-mix-btn');
        if (cancelBtn) {
            cancelBtn.addEventListener('click', closeMixModal);
        }
        
    } catch (error) {
        console.error('Error al abrir el modal de mezcla:', error);
        alert('Ocurrió un error al abrir el formulario. Por favor, intenta nuevamente.');
    }
};

// Cerrar modal de mezcla con animación
export const closeMixModal = () => {
    if (mixModalElement) {
        // Remover clase para animación de salida
        mixModalElement.classList.remove('visible');
        
        // Ocultar después de que termine la animación
        setTimeout(() => {
            mixModalElement.style.display = 'none';
        }, 300); // Tiempo igual a la duración de la transición CSS
    }
};

// Guardar mezcla (nueva o existente)
export const saveMix = async (event, userId) => {
    event.preventDefault();
    
    if (!userId) {
        alert('Debes iniciar sesión para guardar mezclas.');
        return;
    }

    const mixNameInput = document.getElementById('mix-name');
    const mixDescriptionInput = document.getElementById('mix-description');
    const mixIdInput = document.getElementById('mix-id');
    
    if (!mixNameInput || !mixDescriptionInput || !mixIdInput) {
        alert('Error al acceder al formulario. Intenta nuevamente.');
        return;
    }
    
    const mixName = mixNameInput.value.trim();
    const mixDescription = mixDescriptionInput.value.trim();
    const id = mixIdInput.value;

    // Recolectar hierbas seleccionadas
    const selectedHerbs = [];
    document.querySelectorAll('.herb-item input[type="checkbox"]:checked').forEach(checkbox => {
        selectedHerbs.push(checkbox.value);
    });

    // Validaciones
    if (!mixName) {
        alert('El nombre de la mezcla es obligatorio.');
        mixNameInput.focus();
        return;
    }
    
    if (selectedHerbs.length < 2) {
        alert('Debes seleccionar al menos 2 hierbas para crear una mezcla.');
        return;
    }

    // Datos de la mezcla
    const mixData = {
        userId,
        mixName,
        mixDescription,
        selectedHerbs,
    };

    try {
        // Mostrar indicador de carga en el botón de guardar
        const submitBtn = document.querySelector('#mix-form + .modal-footer .btn-primary');
        if (submitBtn) {
            submitBtn.disabled = true;
            submitBtn.innerHTML = '<i class="bi bi-hourglass"></i> Guardando...';
        }
        
        const db = await getDb();
        const doc = window.firebase.firestore.doc;
        const updateDoc = window.firebase.firestore.updateDoc;
        const serverTimestamp = window.firebase.firestore.serverTimestamp;
        const addDoc = window.firebase.firestore.addDoc;
        const collection = window.firebase.firestore.collection;
        mixesCollectionRef = mixesCollectionRef || collection(db, 'userMixes');
        if (id) {
            // Actualizar mezcla existente
            const mixRef = doc(db, 'userMixes', id);
            await updateDoc(mixRef, { 
                ...mixData,
                updatedAt: serverTimestamp()
            });
        } else {
            // Crear nueva mezcla
            await addDoc(mixesCollectionRef, { 
                ...mixData, 
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp() 
            });
        }
          // Mostrar notificación de éxito antes de cerrar el modal
        const action = id ? 'actualizada' : 'creada';
        window.notifications?.showSuccessNotification(`Mezcla ${action} correctamente`);
        
        // Cerrar modal y recargar mezclas
        closeMixModal();
        await loadUserMixes(userId);
        
    } catch (error) {
        console.error("Error al guardar la mezcla:", error);
        window.notifications?.showErrorNotification('Error al guardar la mezcla');
    } finally {
        // Restaurar botón
        const submitBtn = document.querySelector('#mix-form + .modal-footer .btn-primary');
        if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.innerHTML = 'Guardar Mezcla';
        }
    }
};

// Eliminar mezcla
export const deleteMix = async (mixId, userId) => {
    try {
    const db = await getDb();
    const deleteDoc = window.firebase.firestore.deleteDoc;
    const doc = window.firebase.firestore.doc;
    await deleteDoc(doc(db, 'userMixes', mixId));
        await loadUserMixes(userId); // Recargar mezclas del usuario
        window.notifications?.showSuccessNotification('Mezcla eliminada correctamente');
    } catch (error) {
        console.error("Error al eliminar la mezcla:", error);
        window.notifications?.showErrorNotification('Error al eliminar la mezcla');
    }
};

// Mostrar diálogo de confirmación para continuar con la iteración
export const showContinueIterationConfirm = (mixId) => {
    return new Promise((resolve) => {
        Swal.fire({
            title: '¿Desea continuar con la iteración?',
            text: 'Esta acción marcará la mezcla como lista para continuar con el siguiente paso de la iteración.',
            icon: 'question',
            showCancelButton: true,
            confirmButtonColor: '#3085d6',
            cancelButtonColor: '#d33',
            confirmButtonText: 'Sí, continuar',
            cancelButtonText: 'Cancelar'
        }).then((result) => {
            resolve(result.isConfirmed);
        });
    });
};

// Manejar la acción de continuar con la iteración
export const handleContinueIteration = async (mixId, mixName) => {
    try {
        const confirmed = await showContinueIterationConfirm(mixId);
        
        if (confirmed) {
            // Mostrar indicador de carga
            window.notifications?.showInfoNotification('Procesando iteración...');
            
            // Simular proceso de iteración
            await processMixIteration(mixId);
            
            window.notifications?.showSuccessNotification(`Iteración de "${mixName}" completada con éxito`);
        }
    } catch (error) {
        console.error('Error al continuar con la iteración:', error);
        window.notifications?.showErrorNotification('Error al procesar la iteración');
    }
};

// Procesar la iteración de la mezcla
export const processMixIteration = async (mixId) => {
    try {
        // Mostrar una notificación de proceso iniciado
        window.notifications?.showInfoNotification('Procesando iteración...');
        
        const mix = currentUserMixes.find(m => m.id === mixId);
        if (!mix) {
            window.notifications?.showErrorNotification('No se encontró la mezcla seleccionada');
            return;
        }
        
        // Aquí iría la lógica para procesar la iteración según los requisitos
        // Por ejemplo: actualizar el estado de la mezcla, enviar datos al servidor, etc.
        
        // Por ahora, simulamos un proceso con un temporizador
        setTimeout(() => {
            window.notifications?.showSuccessNotification('Iteración completada con éxito');
            
            // Opcional: actualizar UI o estado de la mezcla si es necesario
        }, 1500);
        
    } catch (error) {
        console.error('Error al procesar la iteración:', error);
        window.notifications?.showErrorNotification('Error al procesar la iteración');
    }
};

// Inicializar listeners y configuración
export const initMixesEvents = (userId) => {
    initDOMReferences();
    
    // Botón para añadir nueva mezcla
    const addMixBtn = document.getElementById('add-mix-btn');
    if (addMixBtn) {
        addMixBtn.addEventListener('click', () => openMixModal());
    }
    
    // Botón para cerrar modal
    const closeMixModalBtn = document.getElementById('close-mix-modal');
    if (closeMixModalBtn) {
        closeMixModalBtn.addEventListener('click', closeMixModal);
    }
    
    // Formulario para guardar mezcla
    const mixForm = document.getElementById('mix-form');
    if (mixForm) {
        mixForm.addEventListener('submit', (e) => saveMix(e, userId));
    }

    // Event delegation para los botones en las tarjetas de mezcla
    document.addEventListener('click', function(e) {
        // Botón de continuar iteración
        if (e.target.closest('.continue-iteration-btn')) {
            const mixCard = e.target.closest('.mix-card');
            const mixId = mixCard.dataset.id;
            const mixName = mixCard.querySelector('.mix-name').textContent;
            
            handleContinueIteration(mixId, mixName);
        }
    });
};
