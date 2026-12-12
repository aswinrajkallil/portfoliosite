import { useSite } from '../data/useSite.js'
import { useRef, useState } from "react";
import { post } from "../lib/api.js";
import './Contact.css';

const Contact = ({ section }) => {
  const { settings } = useSite();
  const form = useRef();

  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState(null);

  const validateForm = (name, email, message) => {
    const newErrors = {};

    if (!/^[A-Za-z ]+$/.test(name)) {
      newErrors.name =
        "Name should contain only letters and spaces";
    }

    if (name.trim().length < 3) {
      newErrors.name =
        "Name must be at least 3 characters";
    }

    if (
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    ) {
      newErrors.email =
        "Please enter a valid email address";
    }

    if (message.trim().length < 15) {
      newErrors.message =
        "Message must be at least 15 characters";
    }

    return newErrors;
  };

  const sendEmail = async (e) => {
    e.preventDefault();

    const formData = new FormData(form.current);

    const name = formData.get("name");
    const email = formData.get("email");
    const message = formData.get("message");

    const validationErrors = validateForm(
      name,
      email,
      message
    );

    if (
      Object.keys(validationErrors).length > 0
    ) {
      setErrors(validationErrors);
      form.current.elements.namedItem(Object.keys(validationErrors)[0])?.focus();

      setStatus({
        type: "error",
        text: "Please fix the highlighted fields.",
      });

      return;
    }

    setErrors({});
    setStatus(null);
    setLoading(true);

    const hint = setTimeout(() => setStatus({ type: "waiting", text: "Waking up the server…" }), 5000);
    try {
      await post("/api/contact", { name, email, message, website: formData.get("website") }, { timeout: 60000 });

      setStatus({
        type: "success",
        text:
          "Thank you for reaching out. Your message has been delivered successfully.",
      });

      form.current.reset();
    } catch (error) {
      if (error.status === 400) setErrors(Object.fromEntries(error.errors.map(({field, message}) => [field, message])));

      setStatus({
        type: "error",
        text:
          error.status === 400 ? "Please check the highlighted fields." :
          error.status === 429 ? "Too many messages. Please try again later." :
          "Unable to send your message right now. Please try again later.",
      });
    } finally {
      clearTimeout(hint);
      setLoading(false);
    }
  };

  const fields = [
    { name: 'name', label: 'Your name', placeholder: 'Full name', autoComplete: 'name' },
    { name: 'email', label: 'Email address', placeholder: 'you@example.com', autoComplete: 'email' },
    { name: 'message', label: 'Message', placeholder: 'Tell me about your project…' },
  ]
  return <section id={section.id} className="dispatch-contact tw-grid tw-gap-8">
    <header>
      <h2>{section.numeral}. {settings.contactTitle || section.label}</h2>
      {settings.contactDescription && <p>{settings.contactDescription}</p>}
      {settings.email && <a className="dispatch-email" href={'mailto:' + settings.email}>{settings.email}</a>}
    </header>
    <form ref={form} onSubmit={sendEmail} noValidate className="dispatch-form tw-grid tw-gap-4">
      <input name="website" hidden aria-hidden="true" tabIndex={-1} autoComplete="off" defaultValue="" />
      {fields.map(({ name, label, ...attributes }) => {
        const props = { ...attributes, id: 'dispatch-' + name, name, required: true,
          'aria-invalid': Boolean(errors[name]), 'aria-describedby': errors[name] ? 'error-' + name : undefined }
        return <div className={'dispatch-field field-' + name} key={name}>
          <label htmlFor={props.id}>{label}</label>
          {name === 'message' ? <textarea {...props} rows={5} /> : <input {...props} type={name === 'email' ? 'email' : 'text'} />}
          {errors[name] && <small id={'error-' + name}>{errors[name]}</small>}
        </div>
      })}
      <button type="submit" disabled={loading}>{loading ? 'Sending message…' : 'Send message →'}</button>
      <p className="dispatch-status" role="status">{status?.text}</p>
    </form>
  </section>
}

export default Contact