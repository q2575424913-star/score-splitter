import React, { useState, useEffect, useRef, useCallback } from 'react';

interface Props {
  value: number;
  onChange: (value: number) => void;
  /** 整数模式：blur 时四舍五入为整数 */
  integer?: boolean;
  min?: number;
  max?: number;
  className?: string;
  placeholder?: string;
  title?: string;
  style?: React.CSSProperties;
}

/**
 * 通用的数字输入组件。
 * 使用 type="text" 避免浏览器默认 number 输入框的箭头，
 * 支持自由编辑、全选、复制粘贴，在 blur 时做校验和格式化。
 */
const NumericInput: React.FC<Props> = ({
  value,
  onChange,
  integer = false,
  min,
  max,
  className,
  placeholder,
  title,
  style,
}) => {
  const [text, setText] = useState(() => formatDisplay(value, integer));
  const [isInvalid, setIsInvalid] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const isFocusedRef = useRef(false);

  // 外部 value 变化时，如果输入框未聚焦，同步文本显示
  useEffect(() => {
    if (!isFocusedRef.current) {
      setText(formatDisplay(value, integer));
      setIsInvalid(false);
    }
  }, [value, integer]);

  const handleChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    setText(raw);
    // 输入过程中不做校验，只清除错误态
    if (isInvalid) setIsInvalid(false);
  }, [isInvalid]);

  const handleFocus = useCallback(() => {
    isFocusedRef.current = true;
  }, []);

  const handleBlur = useCallback(() => {
    isFocusedRef.current = false;

    const trimmed = text.trim();

    // 允许空字符串（用户可能正在清空）
    if (trimmed === '' || trimmed === '-' || trimmed === '.' || trimmed === '-.') {
      setIsInvalid(true);
      return;
    }

    const parsed = Number(trimmed);

    // 无效数字
    if (isNaN(parsed) || !isFinite(parsed)) {
      setIsInvalid(true);
      return;
    }

    // 整数模式：四舍五入
    let finalValue = integer ? Math.round(parsed) : parsed;

    // 范围检查
    if (min !== undefined && finalValue < min) {
      finalValue = min;
    }
    if (max !== undefined && finalValue > max) {
      finalValue = max;
    }

    // 通过校验
    setIsInvalid(false);
    setText(formatDisplay(finalValue, integer));
    onChange(finalValue);
  }, [text, integer, min, max, onChange]);

  // Enter 键触发 blur
  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      (e.target as HTMLInputElement).blur();
    }
  }, []);

  const finalClassName = [
    className,
    isInvalid ? 'numeric-input-invalid' : '',
  ].filter(Boolean).join(' ');

  return (
    <input
      ref={inputRef}
      type="text"
      inputMode="decimal"
      value={text}
      onChange={handleChange}
      onFocus={handleFocus}
      onBlur={handleBlur}
      onKeyDown={handleKeyDown}
      className={finalClassName}
      placeholder={placeholder}
      title={isInvalid ? '请输入有效数字' : title}
      style={{
        ...style,
        ...(isInvalid ? { borderColor: '#e63946', backgroundColor: '#fff5f5' } : {}),
      }}
    />
  );
};

/** 将数字格式化为显示文本，整数不带小数点 */
function formatDisplay(value: number, integer: boolean): string {
  if (integer) {
    return String(Math.round(value));
  }
  // 避免浮点显示问题，如 0.35000000000000003
  const rounded = Math.round(value * 10000) / 10000;
  return String(rounded);
}

export default NumericInput;
