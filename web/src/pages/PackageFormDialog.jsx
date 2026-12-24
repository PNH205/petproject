import { useEffect, useRef, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../api/client';
import Button from '../components/Button';
import Field from '../components/Field';
import FormDialog from '../components/FormDialog';
import { useToast } from '../components/Toast';
import { formatMoney } from '../utils/format';
import { PACKAGE_CATEGORY } from '../utils/labels';

const EMPTY = {
  name: '', description: '', category: '', price: '', durationMinutes: '',
  includedPhotos: '', extraPhotoPrice: '', maxRevisions: '',
};
// Các lỗi này do ảnh bìa nhưng backend không kèm tên trường.
const COVER_ERRORS = ['INVALID_IMAGE', 'FILE_TOO_LARGE', 'UPLOAD_ERROR'];
const STORAGE_ERRORS = ['STORAGE_NOT_CONFIGURED', 'STORAGE_ERROR'];

function coverErrorOf(error) {
  if (COVER_ERRORS.includes(error?.code)) return error.message;
  if (STORAGE_ERRORS.includes(error?.code)) return `${error.message}. Gói chưa được lưu; bạn có thể bỏ ảnh để lưu trước.`;
  return undefined;
}

const moneyHint = (value) =>
  /^\d+$/.test(value) ? formatMoney(Number(value)) : 'Đơn vị đồng, chỉ nhập chữ số';

// pkg là gói cần sửa; bỏ trống khi thêm gói mới.
export default function PackageFormDialog({ pkg, onClose }) {
  const queryClient = useQueryClient();
  const toast = useToast();
  const fileRef = useRef(null);
  const [cover, setCover] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [form, setForm] = useState(() =>
    pkg ? Object.fromEntries(Object.keys(EMPTY).map((key) => [key, String(pkg[key])])) : EMPTY
  );

  useEffect(() => {
    if (!cover) return undefined;
    const url = URL.createObjectURL(cover);
    setPreviewUrl(url);
    return () => {
      URL.revokeObjectURL(url);
      setPreviewUrl(null);
    };
  }, [cover]);

  const save = useMutation({
    mutationFn: () => {
      const body = new FormData();
      for (const [key, value] of Object.entries(form)) body.append(key, value);
      if (cover) body.append('cover', cover);
      return pkg ? api.put(`/packages/${pkg._id}`, body) : api.post('/packages', body);
    },
    onSuccess: ({ data }) => {
      queryClient.invalidateQueries({ queryKey: ['packages'] });
      toast(pkg ? `Đã lưu gói ${data.name}` : `Đã thêm gói ${data.name}`);
      onClose();
    },
  });

  const fieldErrors = { ...save.error?.fieldErrors, cover: coverErrorOf(save.error) };
  const field = (name) => ({
    name,
    value: form[name],
    error: fieldErrors[name],
    onChange: (event) => setForm({ ...form, [name]: event.target.value }),
  });
  const number = (name) => ({ ...field(name), inputMode: 'numeric', autoComplete: 'off', maxLength: 12 });

  function removeCover() {
    fileRef.current.value = '';
    fileRef.current.focus();
    setCover(null);
  }

  const image = previewUrl ?? pkg?.coverImage?.url;
  return (
    <FormDialog
      title={pkg ? 'Sửa gói chụp' : 'Thêm gói chụp'}
      confirmLabel={pkg ? 'Lưu thay đổi' : 'Thêm gói'}
      error={save.error}
      fieldErrors={fieldErrors}
      loading={save.isPending}
      onConfirm={() => save.mutate()}
      onClose={onClose}
    >
      <Field label="Tên gói" maxLength={150} autoComplete="off" {...field('name')} />
      <Field label="Loại gói" as="select" {...field('category')}>
        <option value="" disabled>Chọn loại gói</option>
        {Object.entries(PACKAGE_CATEGORY).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
      </Field>
      <Field label="Mô tả" as="textarea" maxLength={3000} {...field('description')} />
      <div className="field-row">
        <Field label="Giá gói" hint={moneyHint(form.price)} {...number('price')} />
        <Field label="Thời lượng (phút)" {...number('durationMinutes')} />
      </div>
      <div className="field-row">
        <Field label="Số ảnh đi kèm" {...number('includedPhotos')} />
        <Field label="Giá mỗi ảnh thêm" hint={moneyHint(form.extraPhotoPrice)} {...number('extraPhotoPrice')} />
      </div>
      <Field label="Số lượt sửa ảnh" hint="Nhập 0 nếu khách không được yêu cầu sửa" {...number('maxRevisions')} />
      <Field label="Ảnh bìa (không bắt buộc)" type="file" name="cover" accept="image/jpeg,image/png" ref={fileRef}
        hint="JPEG hoặc PNG, tối đa 10 MB" error={fieldErrors.cover}
        onChange={(event) => setCover(event.target.files[0] ?? null)} />
      {image && (
        <div className="cover-preview">
          <img src={image} alt={cover ? 'Ảnh bìa vừa chọn' : 'Ảnh bìa hiện tại'} />
          {cover && <Button variant="secondary" onClick={removeCover} disabled={save.isPending}>Bỏ ảnh vừa chọn</Button>}
        </div>
      )}
    </FormDialog>
  );
}
