// CLASE Tarea
class Tarea {
    constructor(titulo, descripcion, fechaVencimiento) {
        this.titulo = titulo;
        this.descripcion = descripcion;
        this.fechaVencimiento = fechaVencimiento;
        this.id = Date.now().toString();
        this.completada = false;
        this.fechaCreacion = new Date().toISOString();
    }

    alternarCompletada() {
        this.completada = !this.completada;
    }

    formatearFecha(fechaISO) {
        try {
            const fecha = new Date(fechaISO);
            return fecha.toLocaleDateString('es-ES', {
                day: '2-digit',
                month: '2-digit',
                year: 'numeric'
            });
        } catch (error) {
            return fechaISO;
        }
    }

    render() {
        const tr = document.createElement('tr');
        tr.dataset.id = this.id;

        if (this.completada) {
            tr.classList.add('completed');
        }

        tr.innerHTML = `
            <td>${this.titulo}</td>
            <td>${this.descripcion}</td>
            <td>${this.formatearFecha(this.fechaVencimiento)}</td>
            <td>
                <span class="status-badge ${this.completada ? 'status-completed' : 'status-pending'}">
                    ${this.completada ? 'Completada' : 'Pendiente'}
                </span>
            </td>
            <td class="actions-cell">
                <button class="btn ${this.completada ? 'btn-warning' : 'btn-success'} toggle-complete-btn">
                    ${this.completada ? '↶ Deshacer' : '✓ Completar'}
                </button>
                <button class="btn btn-danger delete-btn">🗑 Eliminar</button>
            </td>
        `;

        // Event listeners para los botones
        const completeBtn = tr.querySelector('.toggle-complete-btn');
        const deleteBtn = tr.querySelector('.delete-btn');

        if (completeBtn) {
            completeBtn.addEventListener('click', () => {
                this.alternarCompletada();
                gestorTareas.guardarEnLocalStorage();
                gestorTareas.renderizarTareas();
            });
        }

        if (deleteBtn) {
            deleteBtn.addEventListener('click', () => {
                if (confirm(`¿Estás seguro de que quieres eliminar la tarea "${this.titulo}"?`)) {
                    gestorTareas.eliminarTarea(this.id);
                }
            });
        }

        return tr;
    }
}

// CLASE GestorDeTareas
class GestorDeTareas {
    constructor() {
        this.tareas = [];
        this.tareasFiltradas = null;
    }

    init() {
        console.log('Inicializando GestorDeTareas...');
        
        // Cargar tareas desde localStorage
        this.tareas = this.cargarDesdeLocalStorage();
        console.log('Tareas cargadas:', this.tareas.length);
        
        // Vincular eventos
        this.bindEvents();
        
        // Renderizar tareas
        this.renderizarTareas();
        
        // Mostrar mensaje de bienvenida si no hay tareas
        if (this.tareas.length === 0) {
            this.mostrarMensaje('👋 ¡Bienvenido! Agrega tu primera tarea para comenzar', 'success');
        }
        
        console.log('GestorDeTareas inicializado correctamente');
        return true;
    }

    bindEvents() {
        console.log('Vinculando eventos...');
        
        // Formulario
        const taskForm = document.getElementById('taskForm');
        if (taskForm) {
            taskForm.addEventListener('submit', (e) => {
                e.preventDefault();
                this.agregarTarea();
            });
        }

        // Limpiar formulario
        const clearForm = document.getElementById('clearForm');
        if (clearForm) {
            clearForm.addEventListener('click', () => {
                this.limpiarFormulario();
            });
        }

        // Búsqueda
        const searchBtn = document.getElementById('searchBtn');
        if (searchBtn) {
            searchBtn.addEventListener('click', () => {
                this.buscarTarea();
            });
        }

        // Mostrar todas
        const showAllBtn = document.getElementById('showAllBtn');
        if (showAllBtn) {
            showAllBtn.addEventListener('click', () => {
                this.mostrarTodasLasTareas();
            });
        }

        // Búsqueda con Enter
        const searchInput = document.getElementById('searchInput');
        if (searchInput) {
            searchInput.addEventListener('keypress', (e) => {
                if (e.key === 'Enter') {
                    this.buscarTarea();
                }
            });
        }

        console.log('Eventos vinculados correctamente');
    }

    // LOCALSTORAGE
    guardarEnLocalStorage() {
        try {
            localStorage.setItem('tareas', JSON.stringify(this.tareas));
            return true;
        } catch (error) {
            console.error('Error al guardar en localStorage:', error);
            this.mostrarError('Error al guardar las tareas');
            return false;
        }
    }

    cargarDesdeLocalStorage() {
        try {
            const tareasGuardadas = localStorage.getItem('tareas');
            if (tareasGuardadas) {
                const tareasData = JSON.parse(tareasGuardadas);
                // Reconstruir objetos Tarea
                return tareasData.map(data => {
                    const tarea = new Tarea(data.titulo, data.descripcion, data.fechaVencimiento);
                    tarea.id = data.id;
                    tarea.completada = data.completada;
                    tarea.fechaCreacion = data.fechaCreacion;
                    return tarea;
                });
            }
            return [];
        } catch (error) {
            console.error('Error al cargar desde localStorage:', error);
            return [];
        }
    }

    // VALIDACIÓN
    validarFormulario() {
        const titulo = document.getElementById('title').value.trim();
        const descripcion = document.getElementById('description').value.trim();
        const fechaVencimiento = document.getElementById('dueDate').value;

        let esValido = true;

        // Validar título
        const titleError = document.getElementById('titleError');
        if (!titulo) {
            titleError.textContent = 'El título es obligatorio';
            esValido = false;
        } else if (titulo.length < 3) {
            titleError.textContent = 'El título debe tener al menos 3 caracteres';
            esValido = false;
        } else {
            titleError.textContent = '';
        }

        // Validar descripción
        const descriptionError = document.getElementById('descriptionError');
        if (!descripcion) {
            descriptionError.textContent = 'La descripción es obligatoria';
            esValido = false;
        } else if (descripcion.length < 10) {
            descriptionError.textContent = 'La descripción debe tener al menos 10 caracteres';
            esValido = false;
        } else {
            descriptionError.textContent = '';
        }

        // Validar fecha
        const dateError = document.getElementById('dateError');
        if (!fechaVencimiento) {
            dateError.textContent = 'La fecha de vencimiento es obligatoria';
            esValido = false;
        } else {
            dateError.textContent = '';
        }

        return esValido;
    }

    // OPERACIONES CRUD
    agregarTarea() {
        if (!this.validarFormulario()) {
            this.mostrarError('Por favor, corrige los errores en el formulario');
            return;
        }

        const titulo = document.getElementById('title').value.trim();
        const descripcion = document.getElementById('description').value.trim();
        const fechaVencimiento = document.getElementById('dueDate').value;

        // Verificar duplicados
        const tareaDuplicada = this.tareas.find(tarea => 
            tarea.titulo.toLowerCase() === titulo.toLowerCase() && !tarea.completada
        );

        if (tareaDuplicada) {
            this.mostrarError('Ya existe una tarea activa con ese título');
            return;
        }

        try {
            const nuevaTarea = new Tarea(titulo, descripcion, fechaVencimiento);
            this.tareas.push(nuevaTarea);
            
            if (this.guardarEnLocalStorage()) {
                this.mostrarMensaje('✅ Tarea agregada correctamente', 'success');
                this.limpiarFormulario();
                this.renderizarTareas();
            }
        } catch (error) {
            console.error('Error al agregar tarea:', error);
            this.mostrarError('Error al agregar la tarea');
        }
    }

    buscarTarea() {
        const termino = document.getElementById('searchInput').value.trim();
        
        if (!termino) {
            this.mostrarError('Ingresa un término de búsqueda');
            return;
        }

        this.tareasFiltradas = this.tareas.filter(tarea => 
            tarea.titulo.toLowerCase().includes(termino.toLowerCase())
        );

        if (this.tareasFiltradas.length === 0) {
            this.mostrarError('🔍 No se encontraron tareas con ese título');
        } else {
            this.mostrarMensaje(`✅ Se encontraron ${this.tareasFiltradas.length} tarea(s)`, 'success');
        }

        this.renderizarTareas(this.tareasFiltradas);
    }

    eliminarTarea(id) {
        try {
            const tareaIndex = this.tareas.findIndex(tarea => tarea.id === id);
            
            if (tareaIndex === -1) {
                this.mostrarError('Tarea no encontrada');
                return;
            }

            const tareaEliminada = this.tareas.splice(tareaIndex, 1)[0];
            
            // Actualizar tareas filtradas si estamos en modo búsqueda
            if (this.tareasFiltradas) {
                const filteredIndex = this.tareasFiltradas.findIndex(tarea => tarea.id === id);
                if (filteredIndex !== -1) {
                    this.tareasFiltradas.splice(filteredIndex, 1);
                }
            }

            if (this.guardarEnLocalStorage()) {
                this.mostrarMensaje(`🗑️ Tarea "${tareaEliminada.titulo}" eliminada correctamente`, 'success');
                this.renderizarTareas(this.tareasFiltradas || this.tareas);
            }
        } catch (error) {
            console.error('Error al eliminar tarea:', error);
            this.mostrarError('Error al eliminar la tarea');
        }
    }

    mostrarTodasLasTareas() {
        this.tareasFiltradas = null;
        const searchInput = document.getElementById('searchInput');
        if (searchInput) searchInput.value = '';
        
        this.renderizarTareas();
        this.mostrarMensaje('📂 Mostrando todas las tareas', 'success');
    }

    limpiarFormulario() {
        const form = document.getElementById('taskForm');
        if (form) form.reset();
        
        // Limpiar mensajes de error
        const errorElements = document.querySelectorAll('.error-message');
        errorElements.forEach(el => {
            el.textContent = '';
        });
        
        this.mostrarMensaje('🧹 Formulario limpiado', 'success');
    }

    // RENDERIZADO
    renderizarTareas(tareasARenderizar = null) {
        const tbody = document.getElementById('tasksTableBody');
        const noTasksMessage = document.getElementById('noTasksMessage');
        
        if (!tbody || !noTasksMessage) {
            console.error('Elementos de la tabla no encontrados');
            return;
        }

        tbody.innerHTML = '';

        const tareas = tareasARenderizar || this.tareas;

        if (tareas.length === 0) {
            noTasksMessage.classList.add('show');
            return;
        }

        noTasksMessage.classList.remove('show');

        tareas.forEach(tarea => {
            tbody.appendChild(tarea.render());
        });
    }

    // MENSAJES
    mostrarMensaje(mensaje, tipo) {
        const messageArea = document.getElementById('messageArea');
        if (!messageArea) {
            console.log('Mensaje:', mensaje);
            return;
        }
        
        messageArea.innerHTML = `<div class="message ${tipo}">${mensaje}</div>`;
        
        setTimeout(() => {
            if (messageArea) {
                messageArea.innerHTML = '';
            }
        }, 5000);
    }

    mostrarError(mensaje) {
        this.mostrarMensaje(mensaje, 'error');
    }
}

// INICIALIZACIÓN GLOBAL
let gestorTareas;

document.addEventListener('DOMContentLoaded', function() {
    console.log('DOM cargado, inicializando aplicación...');
    
    try {
        gestorTareas = new GestorDeTareas();
        const inicializado = gestorTareas.init();
        
        if (inicializado) {
            console.log('✅ Aplicación inicializada correctamente');
        } else {
            console.error('❌ Error al inicializar la aplicación');
        }
    } catch (error) {
        console.error('❌ Error crítico al inicializar:', error);
        alert('Error crítico al cargar la aplicación. Verifica la consola para más detalles.');
    }
});