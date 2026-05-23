/* ============================================================
   Lens & Light Studio — Main JavaScript
   Gallery, Lightbox, Forms, Booking, Mobile Menu, Animations
   ============================================================ */

'use strict';

// ===================== Mobile Menu =====================
const initMobileMenu = () => {
  const hamburger = document.querySelector('.hamburger');
  const navLinks = document.querySelector('.nav-links');

  if (!hamburger || !navLinks) return;

  hamburger.addEventListener('click', () => {
    hamburger.classList.toggle('active');
    navLinks.classList.toggle('active');
    document.body.style.overflow = navLinks.classList.contains('active') ? 'hidden' : '';
  });

  // Close menu when clicking a nav link
  navLinks.querySelectorAll('a').forEach(link => {
    link.addEventListener('click', () => {
      hamburger.classList.remove('active');
      navLinks.classList.remove('active');
      document.body.style.overflow = '';
    });
  });

  // Close menu on click outside
  document.addEventListener('click', (e) => {
    if (navLinks.classList.contains('active') &&
        !navLinks.contains(e.target) &&
        !hamburger.contains(e.target)) {
      hamburger.classList.remove('active');
      navLinks.classList.remove('active');
      document.body.style.overflow = '';
    }
  });
};

// ===================== Lightbox =====================
const initLightbox = () => {
  const lightbox = document.getElementById('lightbox');
  const lightboxImg = lightbox?.querySelector('img');
  const lightboxCaption = lightbox?.querySelector('.lightbox-caption');
  const closeBtn = lightbox?.querySelector('.lightbox-close');
  const prevBtn = lightbox?.querySelector('.lightbox-prev');
  const nextBtn = lightbox?.querySelector('.lightbox-next');

  if (!lightbox) return;

  let currentIndex = 0;
  let images = [];

  const openLightbox = (index, imgArray) => {
    currentIndex = index;
    images = imgArray;
    updateLightboxImage();
    lightbox.classList.add('active');
    document.body.style.overflow = 'hidden';
  };

  const updateLightboxImage = () => {
    const img = images[currentIndex];
    if (!img) return;
    lightboxImg.src = img.dataset.src || img.src;
    lightboxImg.alt = img.dataset.title || '';
    if (lightboxCaption) {
      lightboxCaption.textContent = img.dataset.title || '';
    }
  };

  const closeLightbox = () => {
    lightbox.classList.remove('active');
    document.body.style.overflow = '';
  };

  const prevImage = () => {
    currentIndex = (currentIndex - 1 + images.length) % images.length;
    updateLightboxImage();
  };

  const nextImage = () => {
    currentIndex = (currentIndex + 1) % images.length;
    updateLightboxImage();
  };

  // Event listeners
  closeBtn?.addEventListener('click', closeLightbox);
  prevBtn?.addEventListener('click', prevImage);
  nextBtn?.addEventListener('click', nextImage);

  // Close on overlay click
  lightbox.addEventListener('click', (e) => {
    if (e.target === lightbox) closeLightbox();
  });

  // Keyboard navigation
  document.addEventListener('keydown', (e) => {
    if (!lightbox.classList.contains('active')) return;
    if (e.key === 'Escape') closeLightbox();
    if (e.key === 'ArrowLeft') prevImage();
    if (e.key === 'ArrowRight') nextImage();
  });

  // Expose open function globally
  window.openLightbox = openLightbox;

  // Attach click handlers to all gallery images
  document.querySelectorAll('.gallery-item').forEach((item, index) => {
    const img = item.querySelector('img');
    if (!img) return;
    img.addEventListener('click', () => {
      // Collect all gallery images in current view
      const visibleItems = document.querySelectorAll('.gallery-item:not([style*="display: none"]) img');
      const imgArray = Array.from(visibleItems);
      const clickIndex = imgArray.indexOf(img);
      if (clickIndex !== -1) {
        openLightbox(clickIndex, imgArray);
      }
    });
  });
};

// ===================== Gallery Filters =====================
const initGalleryFilters = () => {
  const filterBtns = document.querySelectorAll('.filter-btn');
  const galleryItems = document.querySelectorAll('.gallery-item');

  if (!filterBtns.length || !galleryItems.length) return;

  filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      // Update active button
      filterBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');

      const filter = btn.dataset.filter;

      galleryItems.forEach(item => {
        if (filter === 'all') {
          item.style.display = 'block';
        } else {
          item.style.display = item.dataset.category === filter ? 'block' : 'none';
        }
      });
    });
  });
};

// ===================== Contact Form =====================
const initContactForm = () => {
  const form = document.getElementById('contactForm');
  if (!form) return;

  const validateField = (field) => {
    const group = field.closest('.form-group');
    const errorEl = group?.querySelector('.error-message');
    let isValid = true;

    group?.classList.remove('error');

    if (field.required && !field.value.trim()) {
      isValid = false;
      if (errorEl) errorEl.textContent = 'This field is required';
    }

    if (field.type === 'email' && field.value.trim()) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(field.value.trim())) {
        isValid = false;
        if (errorEl) errorEl.textContent = 'Please enter a valid email address';
      }
    }

    if (!isValid && group) group.classList.add('error');
    return isValid;
  };

  const validateForm = () => {
    const fields = form.querySelectorAll('input[required], textarea[required]');
    let allValid = true;
    fields.forEach(field => {
      if (!validateField(field)) allValid = false;
    });
    return allValid;
  };

  // Real-time validation on blur
  form.querySelectorAll('input, textarea').forEach(field => {
    field.addEventListener('blur', () => validateField(field));
    field.addEventListener('input', () => {
      const group = field.closest('.form-group');
      if (group?.classList.contains('error')) validateField(field);
    });
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    const formData = new FormData(form);
    const data = Object.fromEntries(formData.entries());
    data.timestamp = new Date().toISOString();

    // Store submission in localStorage (and serve from JSON file via server)
    const submissions = JSON.parse(localStorage.getItem('contactSubmissions') || '[]');
    submissions.push(data);
    localStorage.setItem('contactSubmissions', JSON.stringify(submissions));

    // Show success message
    const successEl = document.getElementById('formSuccess');
    if (successEl) {
      successEl.classList.add('active');
    }
    form.reset();

    // Try to POST to the server for JSON file storage
    fetch('/api/contact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    }).catch(() => {
      // Fallback: already stored in localStorage
      console.log('Contact form data stored locally');
    });
  });
};

// ===================== Booking Form =====================
const initBookingForm = () => {
  const bookingForm = document.getElementById('bookingForm');
  if (!bookingForm) return;

  // Package selection
  const packageOptions = bookingForm.querySelectorAll('.booking-package-option');
  packageOptions.forEach(option => {
    option.addEventListener('click', () => {
      packageOptions.forEach(o => o.classList.remove('selected'));
      option.classList.add('selected');
      const radio = option.querySelector('input[type="radio"]');
      if (radio) radio.checked = true;
    });
  });

  // Date validation: minimum date = tomorrow
  const dateInput = bookingForm.querySelector('input[type="date"]');
  if (dateInput) {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    dateInput.min = tomorrow.toISOString().split('T')[0];
  }

  // Form submission
  bookingForm.addEventListener('submit', (e) => {
    e.preventDefault();

    // Validate required fields
    const requiredFields = bookingForm.querySelectorAll('[required]');
    let isValid = true;

    requiredFields.forEach(field => {
      const group = field.closest('.form-group');
      if (!field.value.trim()) {
        group?.classList.add('error');
        const errorEl = group?.querySelector('.error-message');
        if (errorEl) errorEl.textContent = 'This field is required';
        isValid = false;
      } else {
        group?.classList.remove('error');
      }
    });

    // Validate email
    const emailField = bookingForm.querySelector('input[type="email"]');
    if (emailField && emailField.value.trim()) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(emailField.value.trim())) {
        const group = emailField.closest('.form-group');
        group?.classList.add('error');
        const errorEl = group?.querySelector('.error-message');
        if (errorEl) errorEl.textContent = 'Please enter a valid email address';
        isValid = false;
      }
    }

    if (!isValid) return;

    const formData = new FormData(bookingForm);
    const data = Object.fromEntries(formData.entries());
    data.timestamp = new Date().toISOString();
    data.type = 'booking';

    // Store locally
    const bookings = JSON.parse(localStorage.getItem('bookingSubmissions') || '[]');
    bookings.push(data);
    localStorage.setItem('bookingSubmissions', JSON.stringify(bookings));

    // Show success message
    const successEl = document.getElementById('bookingSuccess');
    if (successEl) {
      successEl.classList.add('active');
    }
    bookingForm.reset();
    packageOptions.forEach(o => o.classList.remove('selected'));

    // Send to server
    fetch('/api/booking', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    }).catch(() => {
      console.log('Booking data stored locally');
    });
  });
};

// ===================== Scroll Animations =====================
const initScrollAnimations = () => {
  const animatedElements = document.querySelectorAll('.fade-in, .fade-in-left, .fade-in-right, .fade-in-up, .stagger-children');

  if (!animatedElements.length) return;

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        // Don't unobserve so animations can replay if needed
        // but usually we do comment it to play once:
        // observer.unobserve(entry.target);
      }
    });
  }, {
    threshold: 0.1,
    rootMargin: '0px 0px -50px 0px'
  });

  animatedElements.forEach(el => observer.observe(el));
};

// ===================== Active Nav Link Highlighting =====================
const initActiveNav = () => {
  const currentPage = window.location.pathname.split('/').pop() || 'index.html';
  document.querySelectorAll('.nav-links a').forEach(link => {
    const href = link.getAttribute('href');
    if (href === currentPage) {
      link.classList.add('active');
    }
  });
};

// ===================== Initialize Everything =====================
document.addEventListener('DOMContentLoaded', () => {
  initMobileMenu();
  initLightbox();
  initGalleryFilters();
  initContactForm();
  initBookingForm();
  initScrollAnimations();
  initActiveNav();
});