document.addEventListener("DOMContentLoaded", () => {
  // Dynamic copyright year
  const yearEl = document.getElementById("year");
  if (yearEl) {
    yearEl.textContent = new Date().getFullYear();
  }

  // Mobile navigation toggle
  const navToggle = document.getElementById("navToggle");
  const navLinks = document.getElementById("navLinks");

  if (navToggle && navLinks) {
    navToggle.addEventListener("click", () => {
      const isOpen = navLinks.classList.toggle("open");
      navToggle.setAttribute("aria-expanded", String(isOpen));
    });

    navLinks.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        navLinks.classList.remove("open");
        navToggle.setAttribute("aria-expanded", "false");
      });
    });
  }

  // Portfolio category filter
  const filterBtns = document.querySelectorAll(".filter-btn");
  const projectCards = document.querySelectorAll(".project-card");

  filterBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      filterBtns.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");

      const filter = btn.getAttribute("data-filter");
      projectCards.forEach((card) => {
        const category = card.getAttribute("data-category");
        if (filter === "all" || category === filter) {
          card.classList.remove("hidden");
        } else {
          card.classList.add("hidden");
        }
      });
    });
  });

  // Contact form handling (opens email client or shows confirmation)
  const contactForm = document.getElementById("contactForm");
  const formStatus = document.getElementById("formStatus");

  if (contactForm && formStatus) {
    contactForm.addEventListener("submit", (e) => {
      e.preventDefault();

      const name = document.getElementById("name").value.trim();
      const email = document.getElementById("email").value.trim();
      const projectType = document.getElementById("projectType").value;
      const message = document.getElementById("message").value.trim();

      if (!name || !email || !projectType || !message) {
        formStatus.textContent = "Please fill in all fields before submitting.";
        formStatus.className = "form-status error";
        return;
      }

      // Replace "youremail@example.com" with your real email address,
      // or connect this form to Formspree / Web3Forms when hosting online.
      const subject = encodeURIComponent(`New ${projectType} Inquiry from ${name}`);
      const body = encodeURIComponent(
        `Name: ${name}\nEmail: ${email}\nProject Type: ${projectType}\n\nDetails:\n${message}`
      );

      formStatus.textContent =
        "Thank you! Opening your email app so you can send your project request.";
      formStatus.className = "form-status success";

      window.location.href = `mailto:jatinpanditshv123@gmail.com?subject=${subject}&body=${body}`;
      contactForm.reset();
    });

    const whatsappSubmitBtn = document.getElementById("whatsappSubmitBtn");
    if (whatsappSubmitBtn) {
      whatsappSubmitBtn.addEventListener("click", () => {
        const name = document.getElementById("name").value.trim();
        const email = document.getElementById("email").value.trim();
        const projectType = document.getElementById("projectType").value;
        const message = document.getElementById("message").value.trim();

        if (!name || !projectType || !message) {
          formStatus.textContent =
            "Please enter your name, project type, and details before sending on WhatsApp.";
          formStatus.className = "form-status error";
          return;
        }

        const waText = encodeURIComponent(
          `Hi Jatin, I have a project inquiry!\n\nName: ${name}${email ? `\nEmail: ${email}` : ""}\nProject Type: ${projectType}\nDetails: ${message}`
        );

        formStatus.textContent = "Opening WhatsApp with your project message...";
        formStatus.className = "form-status success";
        window.open(`https://wa.me/916265465435?text=${waText}`, "_blank", "noopener,noreferrer");
      });
    }
  }

  // Smooth scroll reveal for cards and sections
  const revealTargets = document.querySelectorAll(
    ".card, .project-card, .process-card, .skill-pill, .cta-box"
  );

  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 }
    );

    revealTargets.forEach((el) => {
      el.classList.add("reveal");
      observer.observe(el);
    });
  }

  // Project Screenshot Gallery Modal
  const modal = document.getElementById("galleryModal");
  const modalTitle = document.getElementById("galleryTitle");
  const modalImg = document.getElementById("galleryImg");
  const modalCaption = document.getElementById("galleryCaption");
  const btnClose = document.getElementById("galleryClose");
  const btnPrev = document.getElementById("galleryPrev");
  const btnNext = document.getElementById("galleryNext");

  let galleryItems = [];
  let currentIndex = 0;

  function renderGalleryItem() {
    if (!galleryItems.length) return;
    const item = galleryItems[currentIndex];
    modalImg.src = item.src;
    modalImg.alt = item.caption;
    modalCaption.textContent = `${item.caption} (${currentIndex + 1} / ${galleryItems.length})`;
    const single = galleryItems.length <= 1;
    btnPrev.classList.toggle("hidden", single);
    btnNext.classList.toggle("hidden", single);
  }

  function closeModal() {
    modal.classList.remove("open");
    modal.setAttribute("aria-hidden", "true");
  }

  document.querySelectorAll(".gallery-trigger").forEach((btn) => {
    btn.addEventListener("click", () => {
      const title = btn.getAttribute("data-title") || "Project Screenshots";
      const raw = btn.getAttribute("data-images") || "";
      galleryItems = raw
        .split(",")
        .map((entry) => {
          const [src, caption] = entry.split("|");
          return { src: src.trim(), caption: (caption || title).trim() };
        })
        .filter((item) => item.src);

      if (!galleryItems.length) return;
      currentIndex = 0;
      modalTitle.textContent = title;
      renderGalleryItem();
      modal.classList.add("open");
      modal.setAttribute("aria-hidden", "false");
    });
  });

  if (btnPrev && btnNext && btnClose && modal) {
    btnPrev.addEventListener("click", () => {
      currentIndex = (currentIndex - 1 + galleryItems.length) % galleryItems.length;
      renderGalleryItem();
    });

    btnNext.addEventListener("click", () => {
      currentIndex = (currentIndex + 1) % galleryItems.length;
      renderGalleryItem();
    });

    btnClose.addEventListener("click", closeModal);

    modal.addEventListener("click", (e) => {
      if (e.target === modal) closeModal();
    });

    document.addEventListener("keydown", (e) => {
      if (!modal.classList.contains("open")) return;
      if (e.key === "Escape") closeModal();
      if (e.key === "ArrowLeft" && galleryItems.length > 1) btnPrev.click();
      if (e.key === "ArrowRight" && galleryItems.length > 1) btnNext.click();
    });
  }
});
