
package com.dreamchaser;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.mybatis.spring.annotation.MapperScan;

@SpringBootApplication
@MapperScan("com.dreamchaser.mapper")
public class DreamChaserApplication {

    public static void main(String[] args) {
        SpringApplication.run(DreamChaserApplication.class, args);
    }
}
 