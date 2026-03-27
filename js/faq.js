const faqs = document.querySelectorAll(".faq");

faqs.forEach(faq => {
    faq.addEventListener("click", () => {
        const isActive = faq.classList.contains("active");

        faqs.forEach(f => f.classList.remove("active"));

        if (!isActive) {
            faq.classList.add("active");
        }
    });
});