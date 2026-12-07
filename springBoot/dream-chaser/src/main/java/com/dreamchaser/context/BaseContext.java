
package com.dreamchaser.context;

public class BaseContext {

    // 创建 ThreadLocal，用来保存当前线程的用户 ID
    private static final ThreadLocal<Long> THREAD_LOCAL =
            new ThreadLocal<>();

    // 设置当前用户 ID
    public static void setCurrentId(Long id) {
        THREAD_LOCAL.set(id);
    }

    // 获取当前用户 ID
    public static Long getCurrentId() {
        return THREAD_LOCAL.get();
    }

    // 删除当前线程保存的用户 ID
    public static void removeCurrentId() {
        THREAD_LOCAL.remove();
    }
}
